class_name Ai
extends RefCounted
## 컴퓨터 상대. level 0 쉬움, 1 보통, 2 어려움

var me: Fighter
var level := 1
var t := 0.0
var move := 0
var fire := 0.0
var jump_t := 0.0
var jump_cd := 0.0


func _init(f: Fighter, lv: int) -> void:
	me = f
	level = lv


func think(h: float) -> void:
	var f := me
	var e := f.foe
	var ar := f.game.arena
	f.atk = false
	f.sp = false
	f.dn = false
	jump_t -= h
	jump_cd -= h
	fire -= h
	var hip := f.pos[Fighter.HIP]
	var d := e.pos[Fighter.HIP] - hip
	var dist := d.length()
	var rng: float = f.w["rng"]
	var melee: bool = f.w["kind"] != "ranged"
	t -= h
	if t <= 0.0:
		t = [0.34, 0.2, 0.1][level] * randf_range(0.7, 1.3)
		var dir := int(signf(d.x))
		if not e.alive:
			move = 0
		elif melee:
			if absf(d.x) > rng * 0.62:
				move = dir
			else:
				move = -dir if randf() < 0.45 else [0, dir][randi() % 2]
		elif absf(d.x) < minf(200.0, rng * 0.55):
			move = -dir
		elif absf(d.x) > rng * 0.9:
			move = dir
		else:
			move = [-1, 0, 1][randi() % 3]
		if e.alive:
			var p: float = [0.45, 0.7, 0.95][level]
			if (melee and dist < rng * 1.15 or not melee and dist < rng * 1.5) and randf() < p:
				fire = 0.12
			if f.sp_cd <= 0.0 and dist < _sp_range() and randf() < [0.1, 0.25, 0.4][level]:
				f.sp = true
			if d.y < -90 and absf(d.x) < 380 or randf() < 0.07:
				jump_t = 0.1
			elif d.y > 110 and f.grounded and f.plat and f.plat.one_way:
				f.dn = true
			# 날아오는 탄 피하기
			if level > 0:
				for s in f.game.combat.shots:
					if s.who != f and s.p.distance_to(hip) < 260 and (hip - s.p).dot(s.v) > 0 and randf() < 0.3 * level:
						jump_t = 0.1
	f.ix = move
	# 맵 공격(프레스, 낙뢰)이 떨어질 자리면 벗어남. 쉬움 단계는 가끔 못 피함
	var run := ar.danger(hip.x)
	if run != 0 and (level > 0 or randf() < 0.5):
		f.ix = run
	# 반격 자세인 카타나는 잘 안 때림
	if e.counter > 0.0 and randf() < 0.4 * level:
		fire = 0.0
	f.atk = fire > 0.0
	# 낭떠러지 처리
	var floor_y := ar.top_below(hip.x, hip.y)
	if f.grounded:
		if move != 0 and ar.top_below(hip.x + move * 55.0, hip.y) > 9000.0:
			if signf(d.x) == move and e.alive and absf(d.x) > 130 and ar.top_below(e.pos[Fighter.HIP].x, e.pos[Fighter.HIP].y) < 9000.0:
				jump_t = 0.1
			else:
				f.ix = -move
	elif floor_y > 9000.0:
		var best := 99999.0
		for p in ar.plats:
			var cx := clampf(hip.x, p.rect.position.x + 40, p.rect.end.x - 40)
			var c := absf(cx - hip.x) + maxf(0.0, hip.y - p.rect.position.y) * 1.5
			if c < best:
				best = c
				f.ix = int(signf(cx - hip.x))
		if f.vel(Fighter.HIP).y > 60 or f.wall != 0:
			jump_t = 0.1
	# 점프는 눌렀다 떼야 다시 나가므로 짧게 깜빡임
	f.up = jump_t > 0.0 and jump_cd <= 0.0 and not f._up_was
	if f.up:
		jump_cd = 0.38
		jump_t = 0.0
	# 혼란에 빠지면 쉬움 단계는 헤매고, 그 이상은 반대로 눌러 버팀
	if f.confused > 0.0 and level > 0:
		f.ix = -f.ix


func _sp_range() -> float:
	match me.w["id"]:
		"sword", "hook": return 300.0
		"hammer": return 230.0
		"flail", "bat", "pan", "katana": return 140.0
		"shield": return 360.0
		"shuriken": return 190.0
		"nunchaku": return 160.0
		"chainsaw": return 300.0
		"rod", "flute", "vampire": return 440.0
		"pickaxe": return 200.0
		"water": return 300.0
		"snowball": return 520.0
		"gravity", "banana": return 520.0
		"shotgun": return 260.0
		"ice", "guitar", "yoyo": return 210.0
		"megaphone": return 320.0
		"fan", "trident", "chicken": return 380.0
		"saber", "clock", "drill", "umbrella": return 700.0
		"glove", "flame", "minigun", "scythe", "bubble", "magnet", "web": return 420.0
	return 620.0
