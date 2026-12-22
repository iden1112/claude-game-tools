class_name Fx
extends Node2D
## 불꽃, 연기, 충격파, 번개, 피해 숫자

class Bit:
	var kind := 0  # 0 불꽃선, 1 연기, 2 고리, 3 글자, 4 번개, 5 조각, 6 섬광
	var p := Vector2.ZERO
	var v := Vector2.ZERO
	var r := 4.0
	var life := 0.5
	var age := 0.0
	var col := Color.WHITE
	var g := 0.0
	var text := ""
	var pts := PackedVector2Array()

var bits: Array[Bit] = []
var low := false  # 낮은 그래픽: 조각 수와 원 둘레 점 수를 줄임


func _add(k: int, p: Vector2, v: Vector2, r: float, life: float, col: Color, g := 0.0) -> Bit:
	if bits.size() > (220 if low else 500):
		bits.pop_front()
	var b := Bit.new()
	b.kind = k
	b.p = p
	b.v = v
	b.r = r
	b.life = life
	b.col = col
	b.g = g
	bits.append(b)
	return b


func sparks(p: Vector2, dir: Vector2, n: int, col: Color, spd := 520.0) -> void:
	if low:
		n = (n + 1) / 2
	for i in n:
		var a := dir.angle() + randf_range(-0.9, 0.9) if dir != Vector2.ZERO else randf() * TAU
		_add(0, p, Vector2.from_angle(a) * randf_range(0.25, 1.0) * spd, randf_range(2.0, 4.5), randf_range(0.18, 0.45), col, 900)


func chips(p: Vector2, n: int, col: Color) -> void:
	if low:
		n = (n + 1) / 2
	for i in n:
		_add(5, p, Vector2(randf_range(-260, 260), randf_range(-420, -60)), randf_range(3, 7), randf_range(0.4, 0.9), col, 1500)


func puff(p: Vector2, n: int, col: Color) -> void:
	if low:
		n = (n + 1) / 2
	for i in n:
		_add(1, p + Vector2(randf_range(-12, 12), randf_range(-4, 4)), Vector2(randf_range(-90, 90), randf_range(-50, 5)), randf_range(6, 13), randf_range(0.3, 0.6), Color(col, 0.75))


func flame(p: Vector2, v: Vector2, r: float) -> void:
	_add(1, p, v, r, randf_range(0.25, 0.5), Color(2.3, randf_range(0.6, 1.3), 0.2, 0.8))


func ring(p: Vector2, r: float, col: Color, life := 0.35) -> void:
	_add(2, p, Vector2.ZERO, r, life, col)


func flash(p: Vector2, r: float, col: Color, life := 0.12) -> void:
	_add(6, p, Vector2.ZERO, r, life, col)


func word(p: Vector2, s: String, col: Color, size := 26.0) -> void:
	_add(3, p, Vector2(randf_range(-30, 30), -130), size, 0.8, col, 160).text = s


func bolt(a: Vector2, b: Vector2, col: Color, w := 5.0, life := 0.22) -> void:
	var o := _add(4, a, Vector2.ZERO, w, life, col)
	var n := maxi(3, int(a.distance_to(b) / 26.0))
	var nor := (b - a).normalized().orthogonal()
	for i in n + 1:
		var j := 0.0 if i == 0 or i == n else randf_range(-17, 17)
		o.pts.append(a.lerp(b, float(i) / n) + nor * j)


func boom(p: Vector2, r: float, col: Color) -> void:
	flash(p, r * 0.9, Color(2.6, 2.2, 1.4), 0.14)
	ring(p, r * 1.25, Color(col.r * 1.6, col.g * 1.6, col.b * 1.6), 0.4)
	sparks(p, Vector2.ZERO, 26, Color(2.4, 1.3, 0.4), 800)
	for i in (7 if low else 14):
		var d := Vector2.from_angle(randf() * TAU)
		_add(1, p + d * r * 0.25, d * randf_range(40, 220), randf_range(16, 34), randf_range(0.4, 0.9), Color("ff9a4a") if i % 3 == 0 else Color("5a5266"))


func step(h: float) -> void:
	for i in range(bits.size() - 1, -1, -1):
		var b := bits[i]
		b.age += h
		if b.age >= b.life:
			bits.remove_at(i)
			continue
		b.v.y += b.g * h
		if b.kind == 1:
			b.v *= 0.975
		b.p += b.v * h


func _process(_d: float) -> void:
	queue_redraw()


func _draw() -> void:
	var font := ThemeDB.fallback_font if not has_meta("font") else get_meta("font") as Font
	for b in bits:
		var u := b.age / b.life
		var k := 1.0 - u
		match b.kind:
			0: draw_line(b.p, b.p - b.v * 0.03, Color(b.col, k), b.r * k + 0.6)
			1: draw_circle(b.p, b.r * (0.6 + u * 0.9), Color(b.col, b.col.a * k))
			2: draw_arc(b.p, maxf(1.0, b.r * sqrt(u)), 0, TAU, 20 if low else 48, Color(b.col, k), 2.0 + 11.0 * k)
			3:
				var w := font.get_string_size(b.text, HORIZONTAL_ALIGNMENT_LEFT, -1, int(b.r)).x
				var at := b.p - Vector2(w * 0.5, 0)
				var a := minf(1.0, k * 2.5)
				draw_string_outline(font, at, b.text, HORIZONTAL_ALIGNMENT_LEFT, -1, int(b.r), 8, Color(Weapons.INK, a))
				draw_string(font, at, b.text, HORIZONTAL_ALIGNMENT_LEFT, -1, int(b.r), Color(b.col, a))
			4:
				draw_polyline(b.pts, Color(b.col, k * 0.45), b.r * 3.2)
				draw_polyline(b.pts, Color(b.col.r * 2.2, b.col.g * 2.2, b.col.b * 2.2, k), b.r)
				draw_polyline(b.pts, Color(2.5, 2.5, 2.5, k), b.r * 0.4)
			5:
				var s := b.r * k + 1.0
				draw_set_transform(b.p, b.age * 9.0)
				draw_rect(Rect2(-s * 0.5, -s * 0.5, s, s), b.col)
				draw_set_transform(Vector2.ZERO)
			6: draw_circle(b.p, b.r * (0.7 + u * 0.5), Color(b.col, k * 0.85))
