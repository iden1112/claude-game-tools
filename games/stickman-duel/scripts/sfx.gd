class_name Sfx
extends Node
## 음원 파일 없이 시작할 때 효과음을 직접 합성합니다.

const RATE := 22050
# 이름: [길이, 시작Hz, 끝Hz, 파형(0 사인, 1 사각), 잡음 비율, 감쇠]
const DEFS := {
	"jump": [0.14, 260, 520, 0, 0.0, 2.0], "swing": [0.16, 500, 160, 0, 0.85, 2.2], "hit": [0.16, 220, 70, 1, 0.5, 3.0],
	"heavy": [0.34, 130, 38, 0, 0.45, 2.6], "clang": [0.28, 1500, 1180, 1, 0.12, 4.0], "shot": [0.16, 420, 90, 1, 0.8, 3.5],
	"bow": [0.18, 620, 210, 0, 0.3, 3.0], "laser": [0.2, 1500, 260, 1, 0.0, 2.6], "boom": [0.75, 100, 26, 0, 0.8, 2.6],
	"ice": [0.3, 1900, 900, 0, 0.2, 3.0], "zap": [0.26, 900, 120, 1, 0.65, 2.4], "dash": [0.24, 240, 700, 0, 0.6, 2.0],
	"warp": [0.34, 300, 1300, 0, 0.1, 1.8], "hole": [0.8, 90, 45, 0, 0.2, 1.4], "fire": [0.2, 160, 70, 0, 0.95, 1.6], "gun": [0.07, 520, 130, 1, 0.7, 3.0], "glass": [0.26, 2300, 1300, 0, 0.45, 3.5],
	"tick": [0.05, 900, 800, 1, 0.0, 3.0],
	"pick": [0.4, 660, 1320, 0, 0.0, 2.2], "go": [0.5, 520, 1040, 1, 0.0, 2.0], "ko": [0.9, 420, 50, 1, 0.3, 2.0], "win": [0.8, 520, 1560, 0, 0.0, 1.6],
}

var bank := {}
var pool: Array[AudioStreamPlayer] = []
var next := 0
var muted := false


func _ready() -> void:
	for n: String in DEFS:
		bank[n] = _make(DEFS[n])
	for i in 14:
		var p := AudioStreamPlayer.new()
		add_child(p)
		pool.append(p)


func _make(d: Array) -> AudioStreamWAV:
	var n := int(float(d[0]) * RATE)
	var data := PackedByteArray()
	data.resize(n * 2)
	var ph := 0.0
	var low := 0.0
	for i in n:
		var u := float(i) / n
		ph += lerpf(d[1], d[2], u) / RATE
		var s := sin(ph * TAU)
		if d[3] == 1:
			s = (signf(s) + s) * 0.4
		low = lerpf(low, randf_range(-1, 1), 0.45)
		var x := lerpf(s, low * 1.6, d[4]) * pow(1.0 - u, d[5]) * minf(1.0, i / 60.0)
		data.encode_s16(i * 2, int(clampf(x * 0.6, -1, 1) * 32000))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.data = data
	return w


func play(n: String, db := 0.0) -> void:
	if muted or pool.is_empty():
		return
	var p := pool[next]
	next = (next + 1) % pool.size()
	p.stream = bank[n]
	p.volume_db = db - 6.0
	p.pitch_scale = randf_range(0.93, 1.07)
	p.play()
