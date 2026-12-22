class_name Backdrop
extends CanvasLayer
## 맵별 원경. 하늘/먼 산/가까운 언덕 세 겹이 카메라에 따라 다르게 움직입니다.
## 각 겹은 한 번만 그려 두고 위치만 옮기므로 가볍습니다.

class Sheet extends Node2D:
	var theme := 0
	var depth := 0
	func _draw() -> void:
		Backdrop.paint(self, theme, depth)

class Air extends Node2D:
	## 화면 앞을 떠다니는 꽃잎, 불티, 눈, 별빛
	var theme := 0
	var bits: Array = []
	var size := Vector2(1280, 720)
	var low := false:
		set(v):
			if v != low:
				low = v
				reset(theme)
	func reset(th: int) -> void:
		theme = th
		bits.clear()
		for i in (18 if low else 46):
			bits.append([Vector2(randf(), randf()), randf_range(0.4, 1.0), randf() * TAU])
	func _process(d: float) -> void:
		size = get_viewport_rect().size
		var v: Vector2 = [Vector2(-0.05, 0.035), Vector2(0.02, -0.09), Vector2(-0.03, 0.08), Vector2(-0.006, 0.0), Vector2(0.03, -0.012), Vector2(-0.07, 0.006), Vector2(0.006, 0.05), Vector2(-0.04, 0.045), Vector2(0.01, -0.03), Vector2(-0.08, 0.5), Vector2(0.04, 0.0)][theme]
		for b: Array in bits:
			b[2] += d * 1.6
			var p: Vector2 = b[0]
			p += (v * float(b[1]) + Vector2(sin(float(b[2])) * 0.012, 0)) * d
			b[0] = Vector2(fposmod(p.x, 1.0), fposmod(p.y, 1.0))
		queue_redraw()
	func _draw() -> void:
		for b: Array in bits:
			var p: Vector2 = b[0] * size
			var k: float = b[1]
			var a: float = b[2]
			match theme:
				0: draw_circle(p, 3.2 * k, Color(1.0, 0.8, 0.85, 0.75))
				1: draw_circle(p, 2.8 * k, Color(2.4, 1.0 + 0.4 * sin(a * 3.0), 0.3, 0.9))
				2: draw_circle(p, 3.4 * k, Color(1, 1, 1, 0.8))
				3: draw_circle(p, 1.6 * k, Color(1.4, 1.5, 2.0, 0.5 + 0.5 * sin(a * 2.0)))
				4: draw_circle(p, 2.0 * k, Color(1.6, 1.1, 0.7, 0.35 + 0.3 * sin(a)))
				5: draw_circle(p, 2.2 * k, Color(1, 1, 1, 0.45))
				6: draw_line(p, p + Vector2.from_angle(a) * 7.0 * k, [Color("ff7ab8"), Color("7ad8ff"), Color("fff07a"), Color("9dff8a")][int(k * 40.0) % 4], 3.0)
				7:
					draw_set_transform(p, a)
					draw_colored_polygon(PackedVector2Array([Vector2(-4, 0) * k * 1.5, Vector2(0, -3) * k * 1.5, Vector2(4, 0) * k * 1.5, Vector2(0, 3) * k * 1.5]), Color(1.0, 0.72, 0.84, 0.85))
					draw_set_transform(Vector2.ZERO)
				8: draw_circle(p, 2.4 * k, Color(1.6, 1.2, 0.6, 0.35 + 0.3 * sin(a * 2.0)))
				9: draw_line(p, p + Vector2(-0.16, 1.0) * 16.0 * k, Color(0.7, 0.8, 1.1, 0.5), 1.6)
				10: draw_circle(p, 3.0 * k, Color(1.0, 0.85, 0.95, 0.6))

var sheets: Array[Sheet] = []
var air: Air


func _init() -> void:
	layer = -10
	for i in 4:
		var s := Sheet.new()
		s.depth = i
		sheets.append(s)
		add_child(s)
	air = Air.new()
	add_child(air)


func set_theme(t: int) -> void:
	for s in sheets:
		s.theme = t
		s.queue_redraw()
	air.reset(t)


func follow(cam: Vector2, zoom: float, vp: Vector2) -> void:
	var k := maxf(vp.x / 1700.0, vp.y / 860.0)
	var off := cam - Vector2(800, 480)
	for i in 4:
		var f: float = [0.0, 0.06, 0.12, 0.22][i]
		var z := k * (1.0 + (zoom - 0.9) * f)
		sheets[i].scale = Vector2(z, z)
		sheets[i].position = vp * 0.5 - Vector2(clampf(off.x, -420, 420), clampf(off.y, -260, 260)) * f * z


## 그림 좌표: 가운데가 (0,0), 가로 -1000..1000, 세로 -500..500
static func paint(c: CanvasItem, th: int, d: int) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = th * 31 + d * 7 + 5
	match th:
		0: _meadow(c, d, r)
		1: _volcano(c, d, r)
		2: _glacier(c, d, r)
		3: _space(c, d, r)
		4: _city(c, d, r)
		5: _sea(c, d, r)
		6: _candy(c, d, r)
		7: _shrine(c, d, r)
		8: _factory(c, d, r)
		9: _peaks(c, d, r)
		10: _skygarden(c, d, r)


static func _factory(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("2a2a3a"), Color("4a3f4f"), Color("8a5a4a"), Color("d08a4a")])
			for i in 6:
				_cloud(c, Vector2(-1000 + i * 380 + r.randf() * 60, -380 + r.randf() * 160), r.randf_range(1.0, 1.8), Color("5a4a55"), Color("3a3040"))
		1:
			# 굴뚝과 연기
			var x := -1100.0
			while x < 1100.0:
				var w := r.randf_range(90, 180)
				var h := r.randf_range(120, 260)
				c.draw_rect(Rect2(x, 300 - h, w, 320 + h), Color("4a3f55"))
				if r.randf() < 0.6:
					var cx := x + w * 0.5
					c.draw_rect(Rect2(cx - 14, 300 - h - 170, 28, 170), Color("3f3548"))
					c.draw_rect(Rect2(cx - 16, 300 - h - 150, 32, 10), Color("c2472f"))
					for k in 4:
						c.draw_circle(Vector2(cx + k * 22, 300 - h - 190 - k * 40), 22 + k * 8, Color(0.5, 0.45, 0.5, 0.35 - k * 0.07))
				x += w + r.randf_range(20, 80)
		2:
			# 톱니바퀴 실루엣
			for i in 8:
				var p := Vector2(-1000 + i * 270 + r.randf() * 80, r.randf_range(160, 300))
				var s := r.randf_range(50, 110)
				var g := PackedVector2Array()
				for k in 24:
					g.append(p + Vector2.from_angle(TAU * k / 24.0) * (s if k % 2 == 0 else s * 0.82))
				c.draw_colored_polygon(g, Color("3a3248"))
				c.draw_circle(p, s * 0.3, Color("2a2438"))
		3:
			c.draw_rect(Rect2(-1200, 380, 2400, 300), Color("2a2438"))
			for i in 24:
				var x := -1150.0 + i * 100
				c.draw_line(Vector2(x, 380), Vector2(x + 50, 330), Color("3f3548"), 6)
				c.draw_line(Vector2(x + 50, 330), Vector2(x + 100, 380), Color("3f3548"), 6)
			c.draw_line(Vector2(-1200, 330), Vector2(1200, 330), Color("3f3548"), 6)


static func _peaks(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("12122a"), Color("262848"), Color("3e3e66"), Color("5e5a80")])
			for i in 9:
				_cloud(c, Vector2(-1050 + i * 260 + r.randf() * 60, -420 + r.randf() * 220), r.randf_range(1.0, 2.0), Color("3a3a58"), Color("252540"))
			# 멀리서 치는 번개
			for i in 3:
				var p := Vector2(r.randf_range(-900, 900), -300)
				var pts := PackedVector2Array([p])
				for k in 6:
					p += Vector2(r.randf_range(-30, 30), 70)
					pts.append(p)
				c.draw_polyline(pts, Color(1.2, 1.2, 1.6, 0.35), 3)
		1:
			for i in 8:
				var x := -1050.0 + i * 280 + r.randf() * 80
				var h := r.randf_range(320, 520)
				var w := r.randf_range(140, 220)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - w, 360), Vector2(x - 20, 360 - h), Vector2(x + 20, 360 - h + 30), Vector2(x + w, 360)]), Color("2e2c48"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - 20, 360 - h), Vector2(x - 50, 360 - h + 70), Vector2(x - 10, 360 - h + 50), Vector2(x + 20, 360 - h + 30)]), Color("7a7896"))
		2:
			_hill(c, 280, 60, 1.4, Color("24223a"), Color("1a182c"), 0.9)
		3:
			_hill(c, 420, 30, 3.1, Color("1a182c"), Color("121022"), 0.6)


static func _skygarden(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("7ab8ff"), Color("a8d4ff"), Color("ffe0f0"), Color("fff6e8")])
			_disc(c, Vector2(-380, -260), 60, Color(1.5, 1.4, 1.1), Color("fff6cf"))
			for i in 8:
				_cloud(c, Vector2(-1000 + i * 290 + r.randf() * 80, -400 + r.randf() * 300), r.randf_range(0.7, 1.5), Color("ffffff"), Color("d8e4f8"))
		1:
			# 멀리 떠 있는 섬들
			for i in 6:
				var p := Vector2(-950 + i * 380 + r.randf() * 100, r.randf_range(-120, 120))
				var w := r.randf_range(80, 150)
				c.draw_colored_polygon(PackedVector2Array([p + Vector2(-w, 0), p + Vector2(w, 0), p + Vector2(w * 0.3, w * 0.8), p + Vector2(0, w * 1.1), p + Vector2(-w * 0.4, w * 0.7)]), Color("b89ac8"))
				c.draw_rect(Rect2(p.x - w, p.y - 10, w * 2, 12), Color("9ad08a"))
				_tree(c, p + Vector2(w * 0.3, -6), 0.6, Color("9ad08a"), Color("6aa86a"))
		2:
			for i in 10:
				_cloud(c, Vector2(-1100 + i * 240 + r.randf() * 60, 260 + r.randf() * 80), r.randf_range(1.2, 2.0), Color("ffffff"), Color("dde6f6"))
		3:
			for i in 12:
				_cloud(c, Vector2(-1100 + i * 200 + r.randf() * 50, 440 + r.randf() * 40), r.randf_range(1.5, 2.4), Color("f4f0ff"), Color("d0cce8"))


static func _sky(c: CanvasItem, cols: Array) -> void:
	var n := cols.size() - 1
	for i in n:
		var y0 := -560.0 + 1120.0 * i / n
		var y1 := -560.0 + 1120.0 * (i + 1) / n
		c.draw_polygon(PackedVector2Array([Vector2(-1200, y0), Vector2(1200, y0), Vector2(1200, y1), Vector2(-1200, y1)]), PackedColorArray([cols[i], cols[i], cols[i + 1], cols[i + 1]]))


static func _ridge_y(x: float, s: float, amp: float, rough: float) -> float:
	var y := sin(x * 0.0031 + s) * amp + sin(x * 0.0077 + s * 2.3) * amp * 0.45
	if rough > 0.0:
		y += (absf(fposmod(x * 0.011 + s, 2.0) - 1.0) - 0.5) * amp * 2.2 * rough
	return y


static func _hill(c: CanvasItem, y: float, amp: float, s: float, a: Color, b: Color, rough := 0.0) -> void:
	var prev_p := Vector2(-1200, y + _ridge_y(-1200, s, amp, rough))
	var bot := 620.0
	for i in range(1, 121):
		var x := -1200.0 + i * 20.0
		var p := Vector2(x, y + _ridge_y(x, s, amp, rough))
		c.draw_polygon(PackedVector2Array([prev_p, p, Vector2(p.x, bot), Vector2(prev_p.x, bot)]), PackedColorArray([a, a, b, b]))
		prev_p = p


static func _cloud(c: CanvasItem, p: Vector2, s: float, top: Color, sh: Color) -> void:
	var puffs := [Vector3(-62, 6, 30), Vector3(-28, -12, 40), Vector3(18, -20, 46), Vector3(58, -2, 34), Vector3(90, 10, 22)]
	for q: Vector3 in puffs:
		c.draw_circle(p + Vector2(q.x, q.y + 9) * s, q.z * s, sh)
	for q: Vector3 in puffs:
		c.draw_circle(p + Vector2(q.x - 3, q.y - 2) * s, q.z * 0.92 * s, top)


static func _disc(c: CanvasItem, p: Vector2, r: float, col: Color, halo: Color) -> void:
	for i in 7:
		c.draw_circle(p, r * (2.9 - i * 0.28), Color(halo, 0.07))
	c.draw_circle(p, r, col)


static func _pine(c: CanvasItem, p: Vector2, s: float, a: Color, b: Color) -> void:
	c.draw_rect(Rect2(p.x - 4 * s, p.y - 14 * s, 8 * s, 20 * s), b.darkened(0.3))
	for i in 3:
		var y := p.y - (10 + i * 24) * s
		var w := (34 - i * 8) * s
		c.draw_colored_polygon(PackedVector2Array([Vector2(p.x - w, y), Vector2(p.x, y - 42 * s), Vector2(p.x + w, y)]), b)
		c.draw_colored_polygon(PackedVector2Array([Vector2(p.x - w, y), Vector2(p.x, y - 42 * s), Vector2(p.x + w * 0.12, y)]), a)


static func _tree(c: CanvasItem, p: Vector2, s: float, a: Color, b: Color) -> void:
	c.draw_line(p, p + Vector2(0, -46 * s), Color("6b4433"), 10 * s)
	for q: Vector3 in [Vector3(-20, -58, 25), Vector3(20, -56, 26), Vector3(0, -82, 30)]:
		c.draw_circle(p + Vector2(q.x + 3, q.y + 5) * s, q.z * s, b)
	for q: Vector3 in [Vector3(-22, -62, 20), Vector3(16, -62, 20), Vector3(-4, -88, 24)]:
		c.draw_circle(p + Vector2(q.x, q.y) * s, q.z * s, a)


static func _meadow(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("3f9fd8"), Color("86cdea"), Color("ffe9c2"), Color("ffd0a0")])
			_disc(c, Vector2(430, -190), 62, Color(1.5, 1.35, 0.95), Color("fff3c4"))
			for i in 7:
				_cloud(c, Vector2(-1000 + i * 310 + r.randf() * 90, -400 + r.randf() * 260), r.randf_range(0.6, 1.4), Color("fffaf0"), Color("cfe3ee"))
		1:
			_hill(c, 60, 70, 1.0, Color("7fb4cf"), Color("cfe3d6"), 0.8)
			_hill(c, 130, 45, 3.2, Color("79b8a6"), Color("b9dcae"), 0.35)
		2:
			_hill(c, 200, 34, 5.0, Color("76bb6c"), Color("5aa35c"))
			for i in 34:
				var x := -1080.0 + i * 64 + r.randf() * 30
				_pine(c, Vector2(x, 206 + _ridge_y(x, 5.0, 34, 0)), r.randf_range(0.6, 1.05), Color("5aa66b"), Color("3b8159"))
			# 풍차
			var w := Vector2(-520, 190)
			c.draw_colored_polygon(PackedVector2Array([w + Vector2(-26, 30), w + Vector2(-15, -100), w + Vector2(15, -100), w + Vector2(26, 30)]), Color("fff1dc"))
			c.draw_colored_polygon(PackedVector2Array([w + Vector2(4, 30), w + Vector2(3, -100), w + Vector2(15, -100), w + Vector2(26, 30)]), Color("dcc0a8"))
			c.draw_colored_polygon(PackedVector2Array([w + Vector2(-21, -98), w + Vector2(0, -132), w + Vector2(21, -98)]), Color("d9573f"))
			for k in 4:
				var a := Vector2.from_angle(0.5 + k * PI / 2)
				var n := a.orthogonal()
				c.draw_line(w + Vector2(0, -100), w + Vector2(0, -100) + a * 78, Color("7a4c36"), 4)
				c.draw_colored_polygon(PackedVector2Array([w + Vector2(0, -100) + a * 18, w + Vector2(0, -100) + a * 78, w + Vector2(0, -100) + a * 78 + n * 18, w + Vector2(0, -100) + a * 18 + n * 18]), Color("fffaf0"))
		3:
			_hill(c, 330, 28, 2.0, Color("4d9a4c"), Color("2f6f41"))
			for i in 15:
				var x := -1080.0 + i * 150 + r.randf() * 60
				_tree(c, Vector2(x, 338 + _ridge_y(x, 2.0, 28, 0)), r.randf_range(0.8, 1.35), Color("5cb352"), Color("357c46"))


static func _volcano(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("24142b"), Color("5a2136"), Color("b8432f"), Color("ff9442")])
			for i in 8:
				_cloud(c, Vector2(-1000 + i * 280, -380 + r.randf() * 150), r.randf_range(1.0, 1.9), Color("4a2a3a"), Color("341c2e"))
		1:
			var p := Vector2(60, 330)
			c.draw_polygon(PackedVector2Array([p + Vector2(-980, 260), p + Vector2(-260, -270), p + Vector2(-110, -480), p + Vector2(110, -480), p + Vector2(280, -250), p + Vector2(1000, 260)]), PackedColorArray([Color("7a2e34"), Color("5a2734"), Color("3f2030"), Color("33192a"), Color("431f2f"), Color("6a2830")]))
			c.draw_colored_polygon(PackedVector2Array([p + Vector2(20, -478), p + Vector2(110, -480), p + Vector2(280, -250), p + Vector2(1000, 260), p + Vector2(330, 260), p + Vector2(120, -240)]), Color(0.12, 0.05, 0.12, 0.45))
			for i in 6:
				c.draw_circle(p + Vector2(0, -500), 190 - i * 26, Color(1.6, 0.5, 0.15, 0.09))
			c.draw_colored_polygon(PackedVector2Array([p + Vector2(-108, -480), p + Vector2(108, -480), p + Vector2(70, -456), p + Vector2(-70, -456)]), Color(2.2, 1.0, 0.3))
			for q: Array in [[-60, -70, -140, -190], [10, 30, 10, 60], [70, 96, 170, 230]]:
				var l := PackedVector2Array([p + Vector2(q[0], -466), p + Vector2(q[1], -360), p + Vector2(q[2], -230), p + Vector2(q[3], -60)])
				c.draw_polyline(l, Color(1.2, 0.3, 0.08), 20)
				c.draw_polyline(l, Color(2.2, 1.1, 0.3), 9)
			for i in 6:
				_cloud(c, p + Vector2(-30 + i * 40, -530 - i * 22), 0.8 + i * 0.2, Color("5c3440"), Color("3b2030"))
		2:
			_hill(c, 250, 60, 2.2, Color("4a1f2d"), Color("8a2f2a"), 0.9)
		3:
			_hill(c, 360, 46, 4.4, Color("2a1420"), Color("46161c"), 0.9)
			for i in 14:
				var x := -1050.0 + i * 160 + r.randf() * 70
				var y := 380 + _ridge_y(x, 4.4, 46, 0.9)
				var h := r.randf_range(60, 150)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - 24, y + 30), Vector2(x - 6, y - h), Vector2(x + 8, y - h * 0.9), Vector2(x + 28, y + 30)]), Color("21101b"))
				c.draw_line(Vector2(x - 7, y - h), Vector2(x - 22, y + 20), Color("c2472f"), 3)


static func _glacier(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("0b1440"), Color("17306b"), Color("2b6a9c"), Color("8fd0dc")])
			for i in 150:
				c.draw_circle(Vector2(r.randf_range(-1000, 1000), r.randf_range(-500, 0)), r.randf_range(0.7, 2.0), Color(1, 1, 1, r.randf_range(0.4, 1.0)))
			_disc(c, Vector2(-520, -300), 44, Color("f4fbff"), Color("a8d8ff"))
			for k in 3:
				var col: Color = [Color(0.3, 1.25, 0.8), Color(0.3, 0.95, 1.2), Color(0.75, 0.45, 1.2)][k]
				for i in 100:
					var x := -1100.0 + i * 22.0
					var y := -250.0 + k * 52 + sin(x * 0.0042 + k * 1.7) * 66 + sin(x * 0.011 + k) * 20
					var y2 := -250.0 + k * 52 + sin((x + 22) * 0.0042 + k * 1.7) * 66 + sin((x + 22) * 0.011 + k) * 20
					var h := 170.0 + sin(x * 0.02 + k) * 34
					var a := 0.2 + 0.12 * sin(x * 0.031 + k * 2.0)
					c.draw_polygon(PackedVector2Array([Vector2(x, y - h), Vector2(x + 22, y2 - h), Vector2(x + 22, y2), Vector2(x, y)]), PackedColorArray([Color(col, 0), Color(col, 0), Color(col, a), Color(col, a)]))
		1:
			for i in 9:
				var x := -1050.0 + i * 250 + r.randf() * 70
				var h := r.randf_range(240, 430)
				var w := r.randf_range(190, 280)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - w, 340), Vector2(x, 340 - h), Vector2(x + w, 340)]), Color("3f74a6"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(x, 340 - h), Vector2(x + w, 340), Vector2(x + 30, 340), Vector2(x - 18, 340 - h * 0.5)]), Color("2c578a"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(x, 340 - h), Vector2(x - w * 0.34, 340 - h * 0.66), Vector2(x - w * 0.14, 340 - h * 0.71), Vector2(x - 4, 340 - h * 0.58), Vector2(x + w * 0.15, 340 - h * 0.7), Vector2(x + w * 0.34, 340 - h * 0.66)]), Color("eaf8ff"))
			_hill(c, 270, 24, 1.0, Color("7fb8d8"), Color("4f8fbd"))
		2:
			_hill(c, 290, 30, 3.3, Color("cdeaf5"), Color("7db6d6"))
			for i in 30:
				var x := -1060.0 + i * 72 + r.randf() * 40
				_pine(c, Vector2(x, 300 + _ridge_y(x, 3.3, 30, 0)), r.randf_range(0.7, 1.2), Color("e6f6fc"), Color("3c7396"))
		3:
			_hill(c, 400, 22, 0.4, Color("f3fbff"), Color("a7d3e8"))
			for i in 9:
				var x := -1000.0 + i * 240 + r.randf() * 80
				var h := r.randf_range(50, 120)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - 34, 420), Vector2(x - 14, 420 - h), Vector2(x + 10, 420 - h * 0.8), Vector2(x + 36, 420)]), Color("9fe0f5"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - 14, 420 - h), Vector2(x + 10, 420 - h * 0.8), Vector2(x + 36, 420), Vector2(x, 420)]), Color("5fa9d0"))


static func _space(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("0a0820"), Color("1b1442"), Color("3a1f5e"), Color("1a1740")])
			for i in 60:
				var p := Vector2(r.randf_range(-1000, 1000), 0)
				p.y = -p.x * 0.35 + r.randf_range(-150, 150)
				c.draw_circle(p, r.randf_range(50, 140), Color([Color("6a3fa8"), Color("3f6ac0"), Color("b8508f")][i % 3], 0.045))
			for i in 320:
				var b := r.randf()
				c.draw_circle(Vector2(r.randf_range(-1100, 1100), r.randf_range(-540, 540)), 0.6 + b * b * 2.0, Color(1.1 + b * 0.6, 1.1 + b * 0.5, 1.4 + b * 0.5, 0.4 + b * 0.6))
		1:
			var p := Vector2(380, -120)
			var rad := 210.0
			for s in 2:
				if s == 1:
					c.draw_circle(p, rad, Color("e08a5a"))
					for i in 9:
						var y := -rad + 24 + i * 46.0
						var th := 7.5 + (i % 3) * 2.5
						var h0 := sqrt(maxf(0.0, rad * rad - (y - th) * (y - th)))
						var h1 := sqrt(maxf(0.0, rad * rad - (y + th) * (y + th)))
						c.draw_colored_polygon(PackedVector2Array([p + Vector2(-h0, y - th), p + Vector2(h0, y - th), p + Vector2(h1, y + th), p + Vector2(-h1, y + th)]), [Color("f2b07a"), Color("c8694c"), Color("ffd0a0")][i % 3])
					# 그늘진 쪽(초승달 모양)
					var sh := PackedVector2Array()
					for i in 31:
						sh.append(p + Vector2.from_angle(-1.1 + i * (2.9 / 30.0)) * (rad + 1))
					for i in 31:
						var a := 1.8 - i * (2.9 / 30.0)
						sh.append(p + Vector2(-58, -38) + Vector2.from_angle(a) * rad * 0.98)
					c.draw_colored_polygon(sh, Color(0.12, 0.05, 0.22, 0.55))
				# 고리: 뒤쪽 절반 먼저, 행성 다음 앞쪽 절반
				for k in 3:
					var arc := PackedVector2Array()
					for i in 41:
						var a := PI * i / 40.0 + (PI if s == 0 else 0.0)
						arc.append(p + Vector2(cos(a) * (310 + k * 30), sin(a) * (62 + k * 7)).rotated(-0.3))
					c.draw_polyline(arc, [Color("f5d7b0"), Color("b88a9e"), Color("8a74a8")][k], 15 - k * 3)
		2:
			var m := Vector2(-560, -230)
			c.draw_circle(m, 70, Color("c3cbe0"))
			for q: Vector3 in [Vector3(-22, -14, 15), Vector3(18, 22, 19), Vector3(24, -28, 9), Vector3(-20, 32, 8)]:
				c.draw_circle(m + Vector2(q.x, q.y), q.z, Color("929cba"))
				c.draw_circle(m + Vector2(q.x + 2, q.y + 3), q.z * 0.8, Color("a7b1cc"))
			for i in 18:
				_rock(c, Vector2(r.randf_range(-1000, 1000), r.randf_range(120, 330)), r.randf_range(10, 34), r, Color("6a6288"), Color("48406a"))
		3:
			for i in 9:
				_rock(c, Vector2(-1000 + i * 250 + r.randf() * 90, r.randf_range(290, 460)), r.randf_range(34, 80), r, Color("554c78"), Color("332b54"))


static func _rock(c: CanvasItem, p: Vector2, s: float, r: RandomNumberGenerator, a: Color, b: Color) -> void:
	var pts := PackedVector2Array()
	for k in 10:
		pts.append(p + Vector2.from_angle(TAU * k / 10.0) * s * r.randf_range(0.82, 1.1))
	c.draw_colored_polygon(pts, b)
	for k in 10:
		pts[k] = (pts[k] - p) * 0.8 + p - Vector2(s, s) * 0.1
	c.draw_colored_polygon(pts, a)
	c.draw_circle(p + Vector2(-s * 0.2, -s * 0.1), s * 0.2, b)
	c.draw_circle(p + Vector2(s * 0.25, s * 0.2), s * 0.13, b)


static func _city(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("3b2a6b"), Color("a3487f"), Color("ff8a62"), Color("ffd58a")])
			_disc(c, Vector2(-120, 60), 118, Color(1.5, 1.05, 0.6), Color("ffd48a"))
			for i in 7:
				_cloud(c, Vector2(-980 + i * 320 + r.randf() * 60, -390 + r.randf() * 230), r.randf_range(0.6, 1.3), Color("ffa98a"), Color("c05f80"))
		1:
			_towers(c, r, 300, 150, 420, 62, Color("b8577a"), Color("ec8c74"), 0.16)
		2:
			_towers(c, r, 360, 130, 400, 92, Color("6e3a70"), Color("b65a72"), 0.42)
		3:
			_towers(c, r, 480, 110, 290, 130, Color("35204f"), Color("5f3262"), 0.6)


static func _towers(c: CanvasItem, r: RandomNumberGenerator, base: float, lo: float, hi: float, w0: float, top: Color, bot: Color, lit: float) -> void:
	var x := -1150.0
	while x < 1150.0:
		var w := w0 * r.randf_range(0.8, 1.5)
		var h := r.randf_range(lo, hi)
		var y := base - h
		c.draw_polygon(PackedVector2Array([Vector2(x, y), Vector2(x + w, y), Vector2(x + w, 620), Vector2(x, 620)]), PackedColorArray([top, top, bot, bot]))
		c.draw_rect(Rect2(x + w * 0.76, y, w * 0.24, 620 - y), Color(0, 0, 0.1, 0.16))
		c.draw_line(Vector2(x + 1.5, y), Vector2(x + 1.5, 600), Color(1.0, 0.75, 0.55, 0.35), 3)
		# 옥상: 물탱크, 첨탑, 안테나, 계단실
		match r.randi() % 5:
			0:
				var q := x + w * 0.45
				c.draw_line(Vector2(q - 10, y), Vector2(q - 10, y - 16), top, 3)
				c.draw_line(Vector2(q + 10, y), Vector2(q + 10, y - 16), top, 3)
				c.draw_rect(Rect2(q - 15, y - 40, 30, 26), top)
				c.draw_colored_polygon(PackedVector2Array([Vector2(q - 18, y - 40), Vector2(q, y - 56), Vector2(q + 18, y - 40)]), top.darkened(0.15))
			1:
				c.draw_colored_polygon(PackedVector2Array([Vector2(x + w * 0.2, y + 1), Vector2(x + w * 0.5, y - 60), Vector2(x + w * 0.8, y + 1)]), top)
				c.draw_line(Vector2(x + w * 0.5, y - 58), Vector2(x + w * 0.5, y - 100), top, 3)
			2:
				c.draw_line(Vector2(x + w * 0.6, y), Vector2(x + w * 0.6, y - 62), top, 3)
				c.draw_circle(Vector2(x + w * 0.6, y - 63), 3.5, Color(2.4, 0.5, 0.4))
			3:
				c.draw_rect(Rect2(x + w * 0.15, y - 22, w * 0.5, 23), top)
		var nx := int((w - 14) / 15.0)
		var ny := int((600 - y) / 21.0)
		for j in ny:
			for i in nx:
				var on := r.randf() < lit
				c.draw_rect(Rect2(x + 9 + i * 15.0, y + 13 + j * 21.0, 8, 12), Color(1.25, 0.95, 0.55, 0.9) if on else Color(0.1, 0.05, 0.2, 0.2))
		x += w + r.randf_range(-4, 14)

static func _sea(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("2f86c9"), Color("74c2ec"), Color("c9ecf7"), Color("fff2d0")])
			_disc(c, Vector2(-420, -250), 58, Color(1.5, 1.4, 1.05), Color("fff6cf"))
			for i in 6:
				_cloud(c, Vector2(-950 + i * 360 + r.randf() * 80, -420 + r.randf() * 200), r.randf_range(0.6, 1.2), Color("ffffff"), Color("c4e2f2"))
			for i in 7:
				var p := Vector2(r.randf_range(-700, 900), r.randf_range(-330, -120))
				var s := r.randf_range(0.7, 1.3)
				c.draw_polyline(PackedVector2Array([p + Vector2(-14, -4) * s, p + Vector2(-6, -8) * s, p, p + Vector2(6, -8) * s, p + Vector2(14, -4) * s]), Color("2d3a55"), 2.5)
		1:
			_hill(c, 160, 50, 2.0, Color("6fae9a"), Color("9ccfbf"), 0.5)
			for i in 6:
				var x := -840.0 + i * 120 + r.randf() * 40
				var y := 150.0 + _ridge_y(x, 2.0, 50, 0.5)
				c.draw_line(Vector2(x, y), Vector2(x + 14, y - 80), Color("6b5a44"), 5)
				for k in 5:
					c.draw_line(Vector2(x + 14, y - 80), Vector2(x + 14, y - 80) + Vector2.from_angle(PI + k * 0.55 - 0.2) * 34, Color("3f8a5c"), 6)
			var sh := Vector2(560, 190)
			c.draw_colored_polygon(PackedVector2Array([sh + Vector2(-80, 0), sh + Vector2(80, 0), sh + Vector2(60, 22), sh + Vector2(-60, 22)]), Color("5a6f8a"))
			c.draw_line(sh + Vector2(0, 0), sh + Vector2(0, -90), Color("5a6f8a"), 4)
			c.draw_colored_polygon(PackedVector2Array([sh + Vector2(4, -86), sh + Vector2(56, -14), sh + Vector2(4, -14)]), Color("8fa2bb"))
		2:
			c.draw_polygon(PackedVector2Array([Vector2(-1200, 200), Vector2(1200, 200), Vector2(1200, 620), Vector2(-1200, 620)]), PackedColorArray([Color("4aa3d8"), Color("4aa3d8"), Color("1f5f99"), Color("1f5f99")]))
			for i in 60:
				var p := Vector2(r.randf_range(-1100, 1100), r.randf_range(215, 560))
				c.draw_line(p, p + Vector2(r.randf_range(16, 40), 0), Color(1, 1, 1, 0.35), 2.5)
		3:
			for i in 12:
				var x := -1100.0 + i * 200 + r.randf() * 60
				c.draw_circle(Vector2(x, 470), r.randf_range(50, 90), Color("2a6ea8"))
				c.draw_arc(Vector2(x, 470), 70, PI * 1.1, PI * 1.6, 12, Color(1, 1, 1, 0.5), 5)


static func _candy(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("b78ce8"), Color("f3a6d6"), Color("ffd6e8"), Color("fff0f6")])
			_disc(c, Vector2(380, -250), 54, Color(1.5, 1.3, 1.1), Color("fff2fa"))
			for i in 7:
				_cloud(c, Vector2(-1000 + i * 320 + r.randf() * 80, -390 + r.randf() * 240), r.randf_range(0.7, 1.4), Color("ffd0ec"), Color("d79cd9"))
		1:
			for i in 7:
				var x := -1000.0 + i * 330 + r.randf() * 80
				var h := r.randf_range(260, 420)
				var w := r.randf_range(200, 280)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - w, 330), Vector2(x - 30, 330 - h), Vector2(x + 30, 330 - h), Vector2(x + w, 330)]), Color("c79be6"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(x - 30, 330 - h), Vector2(x + 30, 330 - h), Vector2(x + w * 0.35, 330 - h * 0.62), Vector2(x + 8, 330 - h * 0.7), Vector2(x - w * 0.3, 330 - h * 0.62)]), Color("fff6fb"))
		2:
			_hill(c, 280, 30, 1.7, Color("ffb3d6"), Color("f08cbf"))
			for i in 11:
				var x := -1000.0 + i * 200 + r.randf() * 70
				var y := 290.0 + _ridge_y(x, 1.7, 30, 0)
				var top := Vector2(x, y - r.randf_range(120, 190))
				c.draw_line(Vector2(x, y), top, Color("fff6fb"), 7)
				var col: Color = [Color("ff5d8f"), Color("5dc8ff"), Color("ffcf4a"), Color("8be07a")][i % 4]
				c.draw_circle(top, 40, col)
				for k in 3:
					c.draw_arc(top, 32 - k * 10, k * 1.3, k * 1.3 + 4.0, 16, Color(1, 1, 1, 0.75), 5)
		3:
			_hill(c, 410, 20, 0.6, Color("ffd9ea"), Color("f5b3d1"))
			for i in 16:
				var x := -1060.0 + i * 140 + r.randf() * 50
				var col: Color = [Color("ff6f9e"), Color("6fd0ff"), Color("ffd45e"), Color("9be86a"), Color("c48cff")][i % 5]
				var s := r.randf_range(22, 38)
				c.draw_circle(Vector2(x, 420), s, col)
				c.draw_rect(Rect2(x - s, 420, s * 2, s), Color("f5b3d1"))
				c.draw_circle(Vector2(x - s * 0.3, 420 - s * 0.4), s * 0.22, Color(1, 1, 1, 0.6))


static func _shrine(c: CanvasItem, d: int, r: RandomNumberGenerator) -> void:
	match d:
		0:
			_sky(c, [Color("0d0d2b"), Color("1d1f4f"), Color("3d3a78"), Color("7a5a9c")])
			for i in 180:
				c.draw_circle(Vector2(r.randf_range(-1000, 1000), r.randf_range(-520, 100)), r.randf_range(0.6, 1.9), Color(1, 1, 1, r.randf_range(0.3, 1.0)))
			_disc(c, Vector2(420, -230), 96, Color(1.5, 1.45, 1.25), Color("fff3c4"))
			c.draw_circle(Vector2(390, -250), 18, Color(0.85, 0.82, 0.7, 0.35))
			c.draw_circle(Vector2(450, -200), 12, Color(0.85, 0.82, 0.7, 0.35))
		1:
			_hill(c, 110, 90, 0.7, Color("2e2c55"), Color("4a3f6e"), 1.0)
			var p := Vector2(-420, 150)
			for k in 4:
				var w := 110.0 - k * 20
				var y := p.y - k * 58
				c.draw_rect(Rect2(p.x - w * 0.6, y - 40, w * 1.2, 40), Color("1f1d3d"))
				c.draw_colored_polygon(PackedVector2Array([Vector2(p.x - w - 14, y - 34), Vector2(p.x + w + 14, y - 34), Vector2(p.x + w * 0.6, y - 58), Vector2(p.x - w * 0.6, y - 58)]), Color("17152f"))
				c.draw_rect(Rect2(p.x - 8, y - 32, 16, 16), Color(2.0, 1.4, 0.6, 0.8))
			c.draw_line(p + Vector2(0, -232), p + Vector2(0, -300), Color("17152f"), 4)
		2:
			_hill(c, 270, 30, 2.6, Color("3a3460"), Color("2b2750"))
			for i in 12:
				var x := -1050.0 + i * 190 + r.randf() * 70
				_tree(c, Vector2(x, 280 + _ridge_y(x, 2.6, 30, 0)), r.randf_range(1.0, 1.5), Color("ffb7d0"), Color("d97aa3"))
		3:
			_hill(c, 420, 18, 5.0, Color("26223f"), Color("1a1830"))
			for i in 10:
				var x := -1000.0 + i * 230 + r.randf() * 60
				c.draw_rect(Rect2(x - 6, 380, 12, 40), Color("4a4566"))
				c.draw_rect(Rect2(x - 16, 362, 32, 20), Color("4a4566"))
				c.draw_rect(Rect2(x - 9, 366, 18, 12), Color(2.2, 1.5, 0.6))
				for k in 4:
					c.draw_circle(Vector2(x, 372), 26 - k * 5, Color(1.6, 1.0, 0.4, 0.07))
