class_name Arena
extends Node2D
## 맵 8종의 발판 배치와 규칙(중력, 미끄러움, 용암)

class Plat:
	var rect: Rect2
	var one_way := false
	var base := Vector2.ZERO
	var amp := Vector2.ZERO
	var rate := 1.0
	var vel := Vector2.ZERO
	var node: PlatView

class PlatView extends Node2D:
	var size := Vector2.ZERO
	var theme := 0
	var thin := false
	func _draw() -> void:
		Arena.draw_plat(self, size, theme, thin)

# plats: [x, y, 너비, 높이, 통과 발판(0/1), 움직임x, 움직임y, 속도]
const MAPS: Array[Dictionary] = [
	{"name": "아침 들판", "spawn": [520, 1080], "y": 560, "plats": [[300, 640, 1000, 260, 0], [400, 490, 200, 22, 1], [1000, 490, 200, 22, 1], [690, 350, 220, 22, 1]]},
	{"name": "화산 분화구", "spawn": [430, 1170], "y": 540, "lava": 850, "plats": [[230, 620, 430, 300, 0], [940, 620, 430, 300, 0], [710, 610, 180, 22, 1, 0, 70, 1.1], [640, 400, 320, 22, 1]]},
	{"name": "오로라 빙하", "spawn": [480, 1120], "y": 540, "ice": true, "plats": [[260, 640, 1080, 240, 0], [740, 570, 120, 80, 0], [330, 470, 210, 22, 1], [1060, 470, 210, 22, 1]]},
	{"name": "우주 정거장", "spawn": [430, 1170], "y": 540, "grav": 0.5, "plats": [[260, 630, 340, 90, 0], [1000, 630, 340, 90, 0], [680, 660, 240, 22, 1, 60, 0, 0.9], [440, 400, 190, 22, 1], [970, 400, 190, 22, 1]]},
	{"name": "노을 옥상", "spawn": [420, 1180], "y": 500, "plats": [[190, 600, 520, 400, 0], [890, 600, 520, 400, 0], [710, 470, 180, 22, 1, 0, 50, 1.2], [270, 430, 180, 22, 1], [1150, 430, 180, 22, 1]]},
	{"name": "해적선 결투", "spawn": [430, 1170], "y": 530, "sea": 800, "plats": [[180, 610, 520, 300, 0], [900, 610, 520, 300, 0], [700, 596, 200, 22, 1, 0, 34, 1.0], [355, 380, 170, 22, 1], [1075, 380, 170, 22, 1]]},
	{"name": "사탕 나라", "spawn": [480, 1120], "y": 560, "plats": [[250, 640, 1100, 260, 0], [730, 560, 140, 80, 0], [370, 480, 180, 22, 1, 0, 60, 1.3], [1050, 480, 180, 22, 1, 0, -60, 1.3], [700, 330, 200, 22, 1, 140, 0, 0.8]]},
	{"name": "달밤 신사", "spawn": [420, 1180], "y": 510, "plats": [[160, 590, 480, 330, 0], [640, 690, 320, 230, 0], [960, 590, 480, 330, 0], [690, 470, 220, 22, 1], [290, 420, 150, 22, 1], [1160, 420, 150, 22, 1]]},
]

var plats: Array[Plat] = []
var grav := 1.0
var slippery := false
var lava_y := 99999.0
var kill_y := 1120.0
var map := 0
var dust := Color.WHITE
var spawn: Array = []
var spawn_y := 0.0
var t := 0.0


func load_map(i: int) -> void:
	for c in get_children():
		c.queue_free()
	plats.clear()
	map = i
	t = 0.0
	var m := MAPS[i]
	grav = m.get("grav", 1.0)
	slippery = m.get("ice", false)
	lava_y = m.get("lava", 99999.0)
	spawn = m["spawn"]
	spawn_y = m["y"]
	dust = [Color("e9dcae"), Color("8a6a6a"), Color("eefaff"), Color("b9c3e0"), Color("e6c6b4"), Color("d9c49a"), Color("ffd1e6"), Color("c9c3b8")][i]
	for a: Array in m["plats"]:
		var p := Plat.new()
		p.rect = Rect2(a[0], a[1], a[2], a[3])
		p.base = p.rect.position
		p.one_way = a[4] == 1
		if a.size() > 5:
			p.amp = Vector2(a[5], a[6])
			p.rate = a[7]
		p.node = PlatView.new()
		p.node.size = p.rect.size
		p.node.theme = i
		p.node.thin = p.one_way
		p.node.position = p.base
		add_child(p.node)
		plats.append(p)
	queue_redraw()


func step(h: float) -> void:
	t += h
	for p in plats:
		if p.amp != Vector2.ZERO:
			var n := p.base + p.amp * sin(t * p.rate)
			p.vel = (n - p.rect.position) / h
			p.rect.position = n
			p.node.position = n


func top_below(x: float, y: float) -> float:
	var best := 99999.0
	for p in plats:
		if x > p.rect.position.x and x < p.rect.end.x and p.rect.position.y > y - 12:
			best = minf(best, p.rect.position.y)
	return best


func solid_at(q: Vector2) -> Plat:
	for p in plats:
		if not p.one_way and p.rect.has_point(q):
			return p
	return null


func _process(_d: float) -> void:
	if map in [1, 3, 4, 5]:
		queue_redraw()


func _draw() -> void:
	if map == 1:
		# 용암: 물결 세 겹
		for k in 3:
			var pts := PackedVector2Array()
			var y0 := lava_y - 14 + k * 20
			for i in 81:
				var x := -600.0 + i * 35.0
				pts.append(Vector2(x, y0 + sin(x * 0.012 + t * (1.3 + k * 0.4) + k * 2.0) * 9.0))
			pts.append(Vector2(2200, 1700))
			pts.append(Vector2(-600, 1700))
			draw_colored_polygon(pts, [Color(1.9, 0.95, 0.25), Color(1.5, 0.5, 0.12), Color(0.95, 0.22, 0.08)][k])
		for i in 9:
			var u := fposmod(t * 0.35 + i * 0.37, 1.0)
			var x := fposmod(i * 317.0 + floorf(t * 0.35 + i * 0.37) * 91.0, 1800.0) - 100.0
			draw_circle(Vector2(x, lava_y + 8 - u * 10), 9.0 * sin(u * PI), Color(2.3, 1.5, 0.4))
	elif map == 4:
		# 크레인 줄
		var p := plats[2]
		for x: float in [12.0, p.rect.size.x - 12.0]:
			draw_line(Vector2(p.rect.position.x + x, p.rect.position.y), Vector2(800, -700), Color("2b2038"), 4)
	elif map == 3:
		for p in plats:
			if not p.one_way:
				for q: float in [0.25, 0.75]:
					var b := Vector2(p.rect.position.x + p.rect.size.x * q, p.rect.end.y + 12)
					var l := 50.0 + sin(t * 23.0 + q * 9.0) * 8.0
					draw_colored_polygon(PackedVector2Array([b + Vector2(-15, 0), b + Vector2(15, 0), b + Vector2(0, l)]), Color(0.5, 1.5, 2.4, 0.75))
					draw_colored_polygon(PackedVector2Array([b + Vector2(-7, 0), b + Vector2(7, 0), b + Vector2(0, l * 0.55)]), Color(1.8, 2.2, 2.6, 0.95))
	elif map == 5:
		# 돛대와 돛, 그 다음 바다
		for p: Plat in [plats[3], plats[4]]:
			var x := p.rect.get_center().x
			draw_line(Vector2(x, 612), Vector2(x, p.rect.position.y - 70), Color("1c1c2e"), 13)
			draw_line(Vector2(x, 612), Vector2(x, p.rect.position.y - 70), Color("7a4a2c"), 8)
			var sway := sin(t * 1.4 + x) * 6.0
			var sail := PackedVector2Array([Vector2(x - 74, 430), Vector2(x + 74, 430), Vector2(x + 82 + sway, 540), Vector2(x - 66 + sway, 540)])
			draw_colored_polygon(sail, Color("f4ead2"))
			draw_polyline(sail + PackedVector2Array([sail[0]]), Color("1c1c2e"), 3)
			draw_circle(Vector2(x + 8 + sway * 0.5, 485), 20, Color("1c1c2e"))
			draw_circle(Vector2(x + 8 + sway * 0.5, 482), 12, Color("f4ead2"))
			draw_rect(Rect2(x + 2 + sway * 0.5, 486, 4, 5), Color("1c1c2e"))
			draw_rect(Rect2(x + 10 + sway * 0.5, 486, 4, 5), Color("1c1c2e"))
			var flag := PackedVector2Array([Vector2(x, p.rect.position.y - 70), Vector2(x + 46 + sway, p.rect.position.y - 58), Vector2(x, p.rect.position.y - 44)])
			draw_colored_polygon(flag, Color("e8433f"))
		var sea := 800.0
		for k in 3:
			var pts := PackedVector2Array()
			var y0 := sea - 18 + k * 26
			for i in 81:
				var x := -600.0 + i * 35.0
				pts.append(Vector2(x, y0 + sin(x * 0.01 + t * (1.0 + k * 0.35) + k * 2.0) * 12.0))
			pts.append(Vector2(2200, 1700))
			pts.append(Vector2(-600, 1700))
			draw_colored_polygon(pts, [Color(0.35, 0.75, 0.95, 0.9), Color("2c6fa8"), Color("1b4a7a")][k])
		for i in 14:
			var x := fposmod(i * 211.0 - t * 40.0, 2400.0) - 500.0
			draw_line(Vector2(x, sea - 8 + sin(x * 0.01 + t) * 12.0), Vector2(x + 26, sea - 8 + sin((x + 26) * 0.01 + t) * 12.0), Color(1.4, 1.5, 1.6, 0.8), 3)
	elif map == 6:
		# 케이크 위 초
		var cake := plats[1].rect
		for k in 3:
			var x := cake.position.x + 30 + k * 40
			draw_rect(Rect2(x - 5, cake.position.y - 30, 10, 30), [Color("ff8fc4"), Color("8fd0ff"), Color("ffe07a")][k])
			draw_circle(Vector2(x, cake.position.y - 36), 6, Color(2.4, 1.5, 0.5))
	elif map == 7:
		# 도리이 기둥과 석등
		for x: float in [716.0, 884.0]:
			draw_rect(Rect2(x - 13, 478, 26, 214), Color("1c1c2e"))
			draw_rect(Rect2(x - 10, 478, 20, 214), Color("d8432f"))
			draw_rect(Rect2(x - 10, 478, 6, 214), Color("f07a5c"))
		draw_rect(Rect2(690, 520, 220, 16), Color("1c1c2e"))
		draw_rect(Rect2(694, 523, 212, 10), Color("d8432f"))
		for p: Plat in [plats[4], plats[5]]:
			var x := p.rect.get_center().x
			draw_rect(Rect2(x - 15, 440, 30, 152), Color("1c1c2e"))
			draw_rect(Rect2(x - 12, 440, 24, 152), Color("8e8a9e"))
			draw_rect(Rect2(x - 30, 452, 60, 40), Color("1c1c2e"))
			draw_rect(Rect2(x - 26, 456, 52, 32), Color("a9a5b8"))
			draw_rect(Rect2(x - 16, 462, 32, 20), Color(2.2, 1.5, 0.6))


static func _box(c: CanvasItem, x: float, y: float, w: float, h: float, col: Color) -> void:
	c.draw_rect(Rect2(x, y, w, h), col)


static func _grad(c: CanvasItem, x: float, y: float, w: float, h: float, a: Color, b: Color) -> void:
	c.draw_polygon(PackedVector2Array([Vector2(x, y), Vector2(x + w, y), Vector2(x + w, y + h), Vector2(x, y + h)]), PackedColorArray([a, a, b, b]))


static func draw_plat(c: CanvasItem, s: Vector2, th: int, thin: bool) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(s.x * 13 + s.y * 7 + th)
	var ink := Color("1c1c2e")
	var w := s.x
	var h := s.y
	match th:
		0:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, Color("4a2f22"))
				_grad(c, 0, 0, w, h, Color("b9794a"), Color("8a5433"))
				for i in int(w / 44.0):
					c.draw_line(Vector2(i * 44 + 44, 3), Vector2(i * 44 + 44, h), Color("6b4026"), 2.5)
				_grass(c, rng, w, 9)
			else:
				var pts := PackedVector2Array([Vector2(0, 0), Vector2(w, 0), Vector2(w + 4, 60), Vector2(w - 2, h * 0.9), Vector2(w * 0.76, h * 1.08), Vector2(w * 0.5, h * 1.22), Vector2(w * 0.23, h * 1.06), Vector2(2, h * 0.88), Vector2(-4, 60)])
				c.draw_polygon(pts, PackedColorArray([Color("a3683f"), Color("a3683f"), Color("8f5736"), Color("6f4130"), Color("5a3329"), Color("4a2a26"), Color("5a3329"), Color("6f4130"), Color("8f5736")]))
				for i in 26:
					var x := rng.randf_range(60, w - 60)
					var y := rng.randf_range(44, 30 + h * 0.45)
					var r := rng.randf_range(5, 13)
					c.draw_circle(Vector2(x, y), r, Color("7d4c34"))
					c.draw_circle(Vector2(x - r * 0.2, y - r * 0.25), r * 0.7, Color("bd8558"))
				_grass(c, rng, w, 22)
				for i in 16:
					var x := rng.randf_range(20, w - 20)
					var col: Color = [Color("fff4d6"), Color("ff8fa3"), Color("ffd45e")][i % 3]
					c.draw_line(Vector2(x, 0), Vector2(x, -13), Color("3f8f4a"), 2)
					for k in 5:
						c.draw_circle(Vector2(x, -15) + Vector2.from_angle(TAU * k / 5.0) * 3.6, 2.7, col)
					c.draw_circle(Vector2(x, -15), 2.2, Color("e58a2c"))
		1:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_grad(c, 0, 0, w, h, Color("6b5560"), Color("3c2e3a"))
				for i in int(w / 36.0):
					c.draw_line(Vector2(i * 36 + 20, 8), Vector2(i * 36 + 30, h), Color(1.8, 0.6, 0.15), 2.5)
			else:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_grad(c, 0, 0, w, h, Color("5d4853"), Color("2b1d28"))
				for i in 14:
					var x := rng.randf_range(10, w - 70)
					var y := rng.randf_range(30, h - 50)
					c.draw_colored_polygon(PackedVector2Array([Vector2(x, y), Vector2(x + 44, y - 9), Vector2(x + 60, y + 15), Vector2(x + 22, y + 30)]), Color(0.45, 0.34, 0.4, 0.55))
				for i in 5:
					var q := Vector2(rng.randf_range(30, w - 30), rng.randf_range(40, 80))
					for k in 4:
						var n := q + Vector2(rng.randf_range(-24, 24), rng.randf_range(22, 44))
						c.draw_line(q, n, Color(0.9, 0.25, 0.05, 0.5), 8)
						c.draw_line(q, n, Color(2.1, 0.95, 0.25), 3)
						q = n
				_box(c, 0, 0, w, 11, Color("8d7480"))
				_box(c, 0, 11, w, 5, Color("40303b"))
		2:
			_box(c, -3, -3, w + 6, h + 6, Color("204a72"))
			_grad(c, 0, 0, w, h, Color("a9e6fb"), Color("3f83bb") if not thin else Color("6cbbe2"))
			if not thin:
				for i in int(w / 90.0) + 1:
					var x := rng.randf_range(0, w - 50)
					var y := rng.randf_range(20, maxf(22.0, h - 90))
					c.draw_colored_polygon(PackedVector2Array([Vector2(x, y), Vector2(x + 26, y), Vector2(x + 8, minf(h, y + 80)), Vector2(x - 8 if x > 8 else x, minf(h, y + 80))]), Color(1, 1, 1, 0.22))
			for i in int(w / 30.0):
				var x := i * 30.0 + 8
				var l := rng.randf_range(12, 34)
				c.draw_colored_polygon(PackedVector2Array([Vector2(x, h), Vector2(x + 14, h), Vector2(x + 7, h + l)]), Color("bdf0ff"))
			var sn := PackedVector2Array([Vector2(-8, 12), Vector2(-6, -5), Vector2(w + 6, -5), Vector2(w + 8, 12)])
			var n := int(w / 26.0)
			for i in n:
				sn.append(Vector2(w - (i + 0.5) * w / n, 10 + (9 if i % 2 == 0 else 0) + rng.randf() * 4))
			c.draw_colored_polygon(sn, Color("f7fdff"))
		3:
			_box(c, -3, -3, w + 6, h + 6, ink)
			_grad(c, 0, 0, w, h, Color("c9d2e6"), Color("6d7896"))
			if not thin:
				for i in int(w / 68.0):
					var x := i * 68.0 + 4
					c.draw_rect(Rect2(x, 24, 60, h - 32), Color("8b96b3"))
					c.draw_rect(Rect2(x, 24, 60, 4), Color("dfe6f5"))
					c.draw_circle(Vector2(x + 7, h - 15), 2.4, Color("4d566f"))
					c.draw_circle(Vector2(x + 53, h - 15), 2.4, Color("4d566f"))
					if i % 2 == 1:
						c.draw_rect(Rect2(x + 13, 40, 34, 18), ink)
						c.draw_rect(Rect2(x + 16, 43, 28, 12), Color(0.5, 1.5, 1.9))
				for i in int(w / 24.0):
					if i % 2 == 0:
						c.draw_colored_polygon(PackedVector2Array([Vector2(i * 24, 10), Vector2(i * 24 + 16, 10), Vector2(i * 24 + 24, 19), Vector2(i * 24 + 8, 19)]), Color("ffc94a"))
			_box(c, 0, 0, w, 4, Color.WHITE)
			_box(c, 0, h - 5, w, 3, Color(0.5, 1.6, 2.2))
		4:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_box(c, 0, 0, w, h, Color("f0a63c"))
				for i in int(w / 22.0):
					c.draw_line(Vector2(i * 22, h), Vector2(i * 22 + 11, 5), Color("a86420"), 3)
					c.draw_line(Vector2(i * 22 + 11, 5), Vector2(i * 22 + 22, h), Color("a86420"), 3)
				_box(c, 0, 0, w, 5, Color("ffd07a"))
			else:
				_building(c, rng, w, h, ink)
		5:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_grad(c, 0, 0, w, h, Color("c08a57"), Color("8a5a35"))
				for i in int(w / 30.0):
					c.draw_line(Vector2(i * 30 + 30, 2), Vector2(i * 30 + 30, h), Color("6b4026"), 2)
				for x: float in [6.0, w - 6.0]:
					c.draw_circle(Vector2(x, h * 0.5), 5, Color("e9d6a8"))
			else:
				var hull := PackedVector2Array([Vector2(-14, 0), Vector2(w + 14, 0), Vector2(w - 6, h * 0.5), Vector2(w - 50, h), Vector2(50, h), Vector2(6, h * 0.5)])
				c.draw_colored_polygon(hull, ink)
				var inner := PackedVector2Array([Vector2(-9, 3), Vector2(w + 9, 3), Vector2(w - 10, h * 0.5), Vector2(w - 54, h - 4), Vector2(54, h - 4), Vector2(10, h * 0.5)])
				c.draw_polygon(inner, PackedColorArray([Color("9a5d35"), Color("9a5d35"), Color("6b3b24"), Color("4a2818"), Color("4a2818"), Color("6b3b24")]))
				for r in int(h / 22.0):
					c.draw_line(Vector2(0, 26 + r * 22), Vector2(w, 26 + r * 22), Color(0.2, 0.1, 0.05, 0.35), 2)
				_box(c, -8, 34, w + 16, 10, Color("ffc94a"))
				for k in int(w / 90.0):
					var q := Vector2(60 + k * 90, 86)
					c.draw_circle(q, 15, ink)
					c.draw_circle(q, 11, Color("e9c46a"))
					c.draw_circle(q, 8, Color("2c5e8a"))
					c.draw_circle(q + Vector2(-3, -3), 2.5, Color("bfe3ff"))
				_box(c, -14, -4, w + 28, 10, ink)
				_box(c, -11, -2, w + 22, 6, Color("c58a55"))
		6:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_box(c, 0, 0, w, h, Color("fff6fb"))
				for i in int(w / 16.0) + 1:
					var x := i * 16.0
					c.draw_colored_polygon(PackedVector2Array([Vector2(x, 0), Vector2(minf(x + 8, w), 0), Vector2(maxf(x - 2, 0), h), Vector2(maxf(x - 10, 0), h)]), Color("ff5d8f"))
				_box(c, 0, 0, w, 4, Color(1, 1, 1, 0.7))
			else:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_grad(c, 0, 0, w, h, Color("8a4f2e"), Color("4e2a1c"))
				for r in int(h / 52.0) + 1:
					for k in int(w / 52.0) + 1:
						_box(c, k * 52 + 5, r * 52 + 40, 42, 42, Color(1, 0.8, 0.6, 0.08))
				var icing := PackedVector2Array([Vector2(-3, -3), Vector2(w + 3, -3), Vector2(w + 3, 16)])
				var n := int(w / 34.0)
				for i in n:
					var x := w - (i + 0.5) * w / n
					icing.append(Vector2(x + 10, 16))
					icing.append(Vector2(x, 16 + rng.randf_range(10, 34)))
					icing.append(Vector2(x - 10, 16))
				icing.append(Vector2(-3, 16))
				c.draw_colored_polygon(icing, Color("ff9cc8"))
				_box(c, -3, -3, w + 6, 6, Color("ffd0e6"))
				for i in int(w / 14.0):
					var p := Vector2(rng.randf_range(4, w - 4), rng.randf_range(1, 13))
					c.draw_line(p, p + Vector2.from_angle(rng.randf() * TAU) * 6, [Color("fff07a"), Color("7ad8ff"), Color("ffffff"), Color("9dff8a")][i % 4], 3)
		7:
			if thin:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_box(c, 0, 0, w, h, Color("d8432f"))
				_box(c, 0, 0, w, 6, Color("2a2233"))
				_box(c, 0, h - 5, w, 3, Color("f07a5c"))
			else:
				_box(c, -3, -3, w + 6, h + 6, ink)
				_grad(c, 0, 0, w, h, Color("6f6b85"), Color("34304a"))
				for r in int(h / 30.0):
					for k in int(w / 60.0) + 1:
						var x := k * 60.0 + (30.0 if r % 2 == 1 else 0.0)
						if x < w:
							c.draw_rect(Rect2(x, 16 + r * 30, minf(60.0, w - x), 30), Color(0.1, 0.08, 0.2, 0.35), false, 2.0)
				var moss := PackedVector2Array([Vector2(-6, 6), Vector2(-4, -4), Vector2(w + 4, -4), Vector2(w + 6, 6)])
				var n := int(w / 22.0)
				for i in n:
					moss.append(Vector2(w - (i + 0.5) * w / n, 8 + (8 if i % 2 == 0 else 0) + rng.randf() * 5))
				c.draw_colored_polygon(moss, Color("4f8a5c"))
				_box(c, -5, -4, w + 10, 5, Color("7fbf7a"))


static func _grass(c: CanvasItem, rng: RandomNumberGenerator, w: float, d: float) -> void:
	var g := PackedVector2Array([Vector2(-8, 4), Vector2(-6, -5), Vector2(w + 6, -5), Vector2(w + 8, 4)])
	var n := int(w / 17.0)
	for i in n:
		g.append(Vector2(w - (i + 0.5) * w / n, d * (1.0 if i % 2 == 0 else 0.45) + rng.randf() * 4))
	c.draw_colored_polygon(g, Color("57b04e"))
	_box(c, -6, -5, w + 12, 6, Color("9be06a"))
	for i in int(w / 11.0):
		var x := i * 11.0 + rng.randf() * 6
		c.draw_colored_polygon(PackedVector2Array([Vector2(x, -4), Vector2(x + 6, -4), Vector2(x + 3 + rng.randf_range(-4, 4), -9 - rng.randf() * 8)]), Color("74c95a"))


static func _building(c: CanvasItem, rng: RandomNumberGenerator, w: float, h: float, ink: Color) -> void:
	_box(c, -3, -3, w + 6, h + 6, ink)
	_grad(c, 0, 0, w, h, Color("a8566a"), Color("5c3159"))
	# 벽돌
	for r in int(h / 14.0):
		for k in int(w / 34.0) + 1:
			if rng.randf() < 0.28:
				var x := k * 34.0 + (17.0 if r % 2 == 1 else 0.0)
				if x + 30 < w:
					_box(c, x, r * 14.0 + 22, 30, 10, Color(1, 0.75, 0.7, 0.1 + rng.randf() * 0.08))
	# 창문: 틀, 유리, 불빛, 커튼, 화분, 실외기
	for r in 4:
		for k in int(w / 86.0):
			var x := k * 86.0 + 24
			var y := r * 96.0 + 48
			_box(c, x - 5, y - 5, 48, 62, ink)
			_box(c, x - 2, y - 2, 42, 56, Color("f0d9c4"))
			var lit := rng.randf() < 0.62
			if lit:
				_grad(c, x + 2, y + 2, 34, 48, Color(1.35, 1.0, 0.5), Color("f29a4a"))
				_box(c, x + 2, y + 2, 8, 48, Color("d9694f"))
				_box(c, x + 28, y + 2, 8, 48, Color("d9694f"))
			else:
				_grad(c, x + 2, y + 2, 34, 48, Color("54598f"), Color("2f2f5c"))
				c.draw_line(Vector2(x + 8, y + 40), Vector2(x + 28, y + 8), Color(1, 1, 1, 0.3), 5)
			c.draw_line(Vector2(x + 19, y), Vector2(x + 19, y + 51), Color("f0d9c4"), 3)
			c.draw_line(Vector2(x, y + 24), Vector2(x + 38, y + 24), Color("f0d9c4"), 3)
			_box(c, x - 8, y + 54, 54, 7, ink)
			_box(c, x - 6, y + 55, 50, 4, Color("d6b59d"))
			if rng.randf() < 0.35:
				_box(c, x + 2, y + 41, 34, 12, Color("c4552f"))
				for q in 7:
					c.draw_circle(Vector2(x + 4 + q * 5, y + 39 - (q % 2) * 4), 5, Color("5fa657"))
					if q % 2 == 0:
						c.draw_circle(Vector2(x + 4 + q * 5, y + 36), 2.5, Color("ff9ab0"))
			elif rng.randf() < 0.3:
				_box(c, x + 4, y + 62, 32, 22, ink)
				_box(c, x + 6, y + 64, 28, 18, Color("ccd3df"))
				c.draw_circle(Vector2(x + 16, y + 73), 7, Color("6d768c"))
	# 옥상 난간과 네온 간판
	_box(c, -10, -4, w + 20, 18, ink)
	_grad(c, -7, -1, w + 14, 12, Color("ffd2a8"), Color("cf8375"))
	var sx := w * 0.5 - 60
	_box(c, sx, 17, 120, 26, ink)
	c.draw_rect(Rect2(sx + 4, 21, 112, 18), Color(0.5, 1.6, 1.9), false, 2.5)
	for i in 5:
		c.draw_circle(Vector2(sx + 20 + i * 20, 30), 4.5, Color(2.2, 0.7, 1.4) if i % 2 == 0 else Color(2.0, 1.6, 0.5))
