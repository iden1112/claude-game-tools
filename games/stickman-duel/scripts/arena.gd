class_name Arena
extends Node2D
## 맵 11종의 발판 배치와 규칙(중력, 미끄러움, 용암, 프레스, 낙뢰, 점프 버섯)

class Plat:
	var rect: Rect2
	var one_way := false
	var base := Vector2.ZERO
	var amp := Vector2.ZERO
	var rate := 1.0
	var vel := Vector2.ZERO
	var belt := 0.0   # 컨베이어 벨트 속도(+ 오른쪽)
	var life := 0.0   # 곡괭이 벽: 남은 시간 (0이면 영구 발판)
	var node: PlatView

## 기계 공장 프레스
class Press:
	var x := 0.0
	var off := 0.0
	var bottom := 240.0
	var hit := [-1, -1]  # 선수별로 몇 번째 주기에 맞았는지
	var slammed := -1

## 번개 봉우리 낙뢰 예고
class Strike:
	var p := Vector2.ZERO
	var t := 1.1

class PlatView extends Node2D:
	var size := Vector2.ZERO
	var theme := 0
	var thin := false
	func _draw() -> void:
		if theme < 0:
			Arena.draw_wall(self, size)
		else:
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
	# 프레스가 주기적으로 내려찍고, 위쪽 양옆 발판은 바깥으로 흐르는 컨베이어 벨트
	{"name": "기계 공장", "spawn": [480, 1120], "y": 550, "press": [600.0, 1000.0], "belts": {1: -110.0, 2: 110.0}, "plats": [[240, 640, 1120, 260, 0], [330, 470, 200, 22, 1], [1070, 470, 200, 22, 1], [690, 360, 220, 22, 1]]},
	# 예고 표시가 뜬 자리에 낙뢰가 떨어짐
	{"name": "번개 봉우리", "spawn": [400, 1200], "y": 520, "storm": true, "plats": [[180, 620, 400, 300, 0], [700, 570, 200, 350, 0], [1020, 620, 400, 300, 0], [500, 440, 130, 22, 1], [970, 440, 130, 22, 1], [720, 340, 160, 22, 1]]},
	# 중력이 약하고, 섬 끝의 버섯을 밟으면 높이 튀어 오름
	{"name": "하늘 정원", "spawn": [440, 1160], "y": 540, "grav": 0.8, "pads": [[275, 640, 70], [1255, 640, 70]], "plats": [[260, 640, 400, 200, 0], [940, 640, 400, 200, 0], [700, 600, 200, 22, 1, 0, 70, 0.9], [300, 400, 170, 22, 1], [1130, 400, 170, 22, 1], [700, 290, 200, 22, 1, 130, 0, 0.6]]},
]

const PAD_JUMP := 1250.0
const PRESS_T := 4.0  # 프레스 한 주기(초)

var game: Game
var plats: Array[Plat] = []
var presses: Array[Press] = []
var strikes: Array[Strike] = []
var pads: Array = []
var storm := false
var storm_t := 0.0
var storm_turn := 0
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
	dust = [Color("e9dcae"), Color("8a6a6a"), Color("eefaff"), Color("b9c3e0"), Color("e6c6b4"), Color("d9c49a"), Color("ffd1e6"), Color("c9c3b8"), Color("a9a59a"), Color("9a96a8"), Color("f4f0ff")][i]
	presses.clear()
	strikes.clear()
	for k in m.get("press", []).size():
		var pr := Press.new()
		pr.x = m["press"][k]
		pr.off = k * PRESS_T * 0.5
		presses.append(pr)
	storm = m.get("storm", false)
	storm_t = 2.0
	storm_turn = randi() % 2
	pads = m.get("pads", [])
	var belts: Dictionary = m.get("belts", {})
	for a: Array in m["plats"]:
		var p := Plat.new()
		p.rect = Rect2(a[0], a[1], a[2], a[3])
		p.base = p.rect.position
		p.one_way = a[4] == 1
		p.belt = belts.get(plats.size(), 0.0)
		if a.size() > 5:
			p.amp = Vector2(a[5], a[6])
			p.rate = a[7]
		p.node = PlatView.new()
		p.node.size = p.rect.size
		p.node.theme = i
		p.node.thin = p.one_way
		p.node.position = p.base
		# 프레스·벨트 화살표·낙뢰 표시가 발판 위에 보이도록
		p.node.show_behind_parent = i in [8, 9]
		add_child(p.node)
		plats.append(p)
	queue_redraw()


func step(h: float) -> void:
	t += h
	for i in range(plats.size() - 1, -1, -1):
		var p := plats[i]
		if p.amp != Vector2.ZERO:
			var n := p.base + p.amp * sin(t * p.rate)
			p.vel = (n - p.rect.position) / h
			p.rect.position = n
			p.node.position = n
		# 곡괭이 벽: 솟아오르는 모습, 시간이 다 되면 무너짐
		if p.life > 0.0:
			p.life -= h
			p.node.scale.y = minf(1.0, p.node.scale.y + h * 8.0)
			p.node.modulate.a = minf(1.0, p.life * 3.0)
			if p.life <= 0.0:
				if game:
					game.fx.chips(p.rect.get_center(), 14, Color("8a8478"))
				p.node.queue_free()
				plats.remove_at(i)
	if game:
		_step_presses()
		_step_storm(h)


## 곡괭이 필살기: 잠깐 서 있는 돌벽
func add_wall(r: Rect2, life: float) -> void:
	var p := Plat.new()
	p.rect = r
	p.base = r.position
	p.life = life
	p.node = PlatView.new()
	p.node.size = r.size
	p.node.theme = -1
	# 바닥에서 솟아오르도록 아래쪽 모서리를 기준으로 그리고 키움 (draw_wall 참고)
	p.node.position = r.position + Vector2(0, r.size.y)
	p.node.scale.y = 0.05
	add_child(p.node)
	plats.append(p)


func pad_at(x: float, top: float) -> bool:
	for q: Array in pads:
		if x > q[0] and x < q[0] + q[2] and absf(top - q[1]) < 3.0:
			return true
	return false


## 프레스 한 주기: 대기 → 경고(흔들림) → 쾅 → 버팀 → 올라감
func _press_phase(pr: Press) -> float:
	return fposmod(t + pr.off, PRESS_T)


func _step_presses() -> void:
	for pr in presses:
		var u := _press_phase(pr)
		var down := 640.0
		var up := 240.0
		if u < 3.1:
			pr.bottom = up
		elif u < 3.22:
			pr.bottom = lerpf(up, down, (u - 3.1) / 0.12)
		elif u < 3.6:
			pr.bottom = down
		else:
			pr.bottom = lerpf(down, up, (u - 3.6) / 0.4)
		var cycle := int((t + pr.off) / PRESS_T)
		if u >= 3.22 and pr.slammed != cycle:
			pr.slammed = cycle
			game.fx.chips(Vector2(pr.x, down), 18, dust)
			game.fx.puff(Vector2(pr.x - 50, down - 6), 6, dust)
			game.fx.puff(Vector2(pr.x + 50, down - 6), 6, dust)
			game.shake(10)
			game.sfx.play("heavy", -2.0)
		if u < 3.1 or u > 3.4:
			continue
		var head := Rect2(pr.x - 55, pr.bottom - 70, 110, 70).grow(6)
		for f in game.fighters:
			if not f.alive or pr.hit[f.idx] == cycle or f.burrow > 0.0:
				continue
			if head.has_point(f.pos[Fighter.NECK]) or head.has_point(f.pos[Fighter.HIP]) or head.has_point(f.pos[Fighter.HEAD]):
				pr.hit[f.idx] = cycle
				var side := signf(f.pos[Fighter.HIP].x - pr.x)
				if side == 0.0:
					side = 1.0
				f.hurt(24, Vector2(side * 700, -260), f.pos[Fighter.NECK])
				f.stun = maxf(f.stun, 0.8)
				game.fx.word(f.pos[Fighter.HEAD] + Vector2(0, -40), "쾅!", Color("ffcf4a"), 32)


func _step_storm(h: float) -> void:
	if not storm:
		return
	storm_t -= h
	if storm_t <= 0.0 and game.state != Game.S.ROLL:
		storm_t = randf_range(2.0, 2.8)
		storm_turn = 1 - storm_turn
		var f: Fighter = game.fighters[storm_turn]
		if f.alive:
			var x := f.pos[Fighter.HIP].x + f.vel(Fighter.HIP).x * 0.3 + randf_range(-40, 40)
			var top := top_below(x, f.pos[Fighter.HIP].y - 30)
			var s := Strike.new()
			s.p = Vector2(x, top if top < 9000.0 else f.pos[Fighter.HIP].y + 300.0)
			strikes.append(s)
			game.sfx.play("tick", -2.0)
	for i in range(strikes.size() - 1, -1, -1):
		var s := strikes[i]
		s.t -= h
		if s.t > 0.0:
			continue
		strikes.remove_at(i)
		game.fx.bolt(Vector2(s.p.x + randf_range(-60, 60), -700), s.p, Color("fff06a"), 12, 0.35)
		game.fx.flash(s.p, 110, Color(2.4, 2.3, 1.2), 0.16)
		game.fx.sparks(s.p, Vector2.UP, 20, Color(2.4, 2.1, 0.8), 700)
		game.sfx.play("zap", 3.0)
		game.shake(12)
		for f in game.fighters:
			var q := f.pos[Fighter.HIP]
			if f.alive and f.burrow <= 0.0 and absf(q.x - s.p.x) < 58.0 and q.y < s.p.y + 20.0 and q.y > s.p.y - 400.0:
				f.hurt(18, Vector2(signf(q.x - s.p.x) * 250, -520), f.pos[Fighter.NECK])
				f.stun = maxf(f.stun, 0.5)
				game.fx.word(f.pos[Fighter.HEAD] + Vector2(0, -40), "찌릿!", Color("fff06a"), 30)


## AI용: x 근처에 곧 공격이 떨어지는지. 떨어지면 피할 방향(-1/1), 아니면 0
func danger(x: float) -> int:
	for pr in presses:
		var u := _press_phase(pr)
		if u > 2.4 and u < 3.4 and absf(x - pr.x) < 95.0:
			return 1 if x >= pr.x else -1
	for s in strikes:
		if absf(x - s.p.x) < 85.0:
			return 1 if x >= s.p.x else -1
	return 0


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
	if map in [1, 3, 4, 5, 8, 9, 10]:
		queue_redraw()


func _draw() -> void:
	if map == 8:
		_draw_factory()
	elif map == 9:
		_draw_storm()
	elif map == 10:
		_draw_pads()
	elif map == 1:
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


func _draw_factory() -> void:
	var ink := Color("1c1c2e")
	# 컨베이어 벨트: 흐르는 쪽으로 움직이는 화살표
	for p in plats:
		if p.belt == 0.0:
			continue
		var r := p.rect
		var dir := signf(p.belt)
		for k in int(r.size.x / 40.0):
			var x := r.position.x + fposmod(k * 40.0 + t * p.belt, r.size.x - 16.0) + 8.0
			var y := r.position.y + 11.0
			draw_colored_polygon(PackedVector2Array([Vector2(x - dir * 6, y - 6), Vector2(x + dir * 6, y), Vector2(x - dir * 6, y + 6)]), Color(2.0, 1.5, 0.4))
		for x: float in [r.position.x + 8.0, r.end.x - 8.0]:
			draw_circle(Vector2(x, r.position.y + 11), 9, ink)
			draw_circle(Vector2(x, r.position.y + 11), 6, Color("8d9bb3"))
			draw_line(Vector2(x, r.position.y + 11), Vector2(x, r.position.y + 11) + Vector2.from_angle(t * p.belt * 0.1) * 6, ink, 2)
	# 프레스
	for pr in presses:
		var u := _press_phase(pr)
		var warn := u > 2.2 and u < 3.1
		var jit := randf_range(-2.5, 2.5) if warn else 0.0
		var b := pr.bottom
		var x := pr.x + jit
		draw_rect(Rect2(x - 14, -700, 28, b - 60 + 700), ink)
		draw_rect(Rect2(x - 10, -700, 20, b - 60 + 700), Color("8d9bb3"))
		draw_rect(Rect2(x - 10, -700, 6, b - 60 + 700), Color("c9d2e6"))
		draw_rect(Rect2(x - 58, b - 73, 116, 73), ink)
		draw_rect(Rect2(x - 54, b - 69, 108, 65), Color("59627a"))
		for k in 5:
			var sx := x - 54 + k * 24.0
			draw_colored_polygon(PackedVector2Array([Vector2(sx, b - 20), Vector2(sx + 12, b - 20), Vector2(sx + 24, b - 4), Vector2(sx + 12, b - 4)]), Color("ffc94a"))
		var lamp := Color(2.6, 0.5, 0.3) if warn and fmod(t, 0.2) < 0.1 else Color("6b2a2a")
		draw_circle(Vector2(x, b - 46), 9, ink)
		draw_circle(Vector2(x, b - 46), 6, lamp)
		# 바닥에 경고 띠
		if warn:
			var a := 0.25 + 0.25 * sin(t * 30.0)
			draw_rect(Rect2(pr.x - 55, 600, 110, 40), Color(2.2, 0.4, 0.2, a))


func _draw_storm() -> void:
	for s in strikes:
		var k := 1.0 - s.t / 1.1
		var a := 0.35 + 0.35 * sin(t * 28.0)
		draw_arc(s.p + Vector2(0, -4), 58, PI, TAU, 24, Color(2.4, 2.2, 0.5, a), 5)
		draw_line(s.p + Vector2(-58, -4), s.p + Vector2(58, -4), Color(2.4, 2.2, 0.5, a), 5)
		draw_rect(Rect2(s.p.x - 58, s.p.y - 400 * k, 116, 400 * k), Color(1.6, 1.5, 0.4, 0.08 + 0.08 * k))
		# 위에 모이는 먹구름
		for i in 5:
			draw_circle(Vector2(s.p.x - 60 + i * 30, -120 + sin(i * 1.7) * 10), 34.0 * (0.6 + 0.4 * k), Color(0.2, 0.2, 0.3, 0.7))


func _draw_pads() -> void:
	var ink := Color("1c1c2e")
	for q: Array in pads:
		var x: float = q[0]
		var y: float = q[1]
		var w: float = q[2]
		var sq := 1.0 + 0.06 * sin(t * 6.0 + x)
		draw_rect(Rect2(x + w * 0.5 - 9, y - 22, 18, 22), ink)
		draw_rect(Rect2(x + w * 0.5 - 6, y - 22, 12, 22), Color("fff1dc"))
		var cap := PackedVector2Array()
		for i in 15:
			cap.append(Vector2(x + w * 0.5, y - 20) + Vector2.from_angle(PI + PI * i / 14.0) * Vector2(w * 0.5 + 6, 30 * sq))
		draw_colored_polygon(cap, ink)
		for i in cap.size():
			cap[i] = Vector2(x + w * 0.5, y - 20) + (cap[i] - Vector2(x + w * 0.5, y - 20)) * 0.86
		draw_colored_polygon(cap, Color("ff5d8f"))
		for d: Vector2 in [Vector2(-14, -12), Vector2(10, -20), Vector2(20, -8)]:
			draw_circle(Vector2(x + w * 0.5, y - 20) + d, 4.5, Color("fff6fb"))


## 곡괭이 벽 (원점이 아래 왼쪽 모서리)
static func draw_wall(c: CanvasItem, s: Vector2) -> void:
	var ink := Color("1c1c2e")
	c.draw_rect(Rect2(-3, -s.y - 3, s.x + 6, s.y + 3), ink)
	c.draw_rect(Rect2(0, -s.y, s.x, s.y), Color("8a8478"))
	for r in int(s.y / 22.0):
		var y := -s.y + r * 22.0
		c.draw_line(Vector2(0, y), Vector2(s.x, y), Color("5e594f"), 2)
		var x := s.x * (0.5 if r % 2 == 0 else 0.25)
		c.draw_line(Vector2(x, y), Vector2(x, y + 22), Color("5e594f"), 2)
	c.draw_rect(Rect2(0, -s.y, 6, s.y), Color("a9a395"))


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
		8:
			# 기계 공장: 철판과 경고 줄무늬
			_box(c, -3, -3, w + 6, h + 6, ink)
			if thin:
				_box(c, 0, 0, w, h, Color("3c4457"))
				_box(c, 0, 0, w, 4, Color("8d9bb3"))
				_box(c, 0, h - 4, w, 4, Color("2a2f3e"))
			else:
				_grad(c, 0, 0, w, h, Color("6d7896"), Color("2f3547"))
				for i in int(w / 40.0) + 1:
					c.draw_colored_polygon(PackedVector2Array([Vector2(i * 40, 4), Vector2(minf(w, i * 40 + 20), 4), Vector2(minf(w, i * 40 + 34), 18), Vector2(minf(w, i * 40 + 14), 18)]), Color("ffc94a"))
				_box(c, 0, 0, w, 4, Color("c9d2e6"))
				for i in int(w / 120.0):
					var x := i * 120.0 + 40
					c.draw_rect(Rect2(x, 50, 80, h - 70), Color("4d566f"))
					c.draw_rect(Rect2(x, 50, 80, 4), Color("8b96b3"))
					for k in 4:
						c.draw_circle(Vector2(x + 6 + (k % 2) * 68, 58 + (k >> 1) * (h - 86)), 3, Color("2a2f3e"))
		9:
			# 번개 봉우리: 어두운 바위
			_box(c, -3, -3, w + 6, h + 6, ink)
			if thin:
				_grad(c, 0, 0, w, h, Color("7a7690"), Color("4a4660"))
				_box(c, 0, 0, w, 4, Color("a9a5c0"))
			else:
				_grad(c, 0, 0, w, h, Color("5a5670"), Color("26233a"))
				for i in 12:
					var x := rng.randf_range(10, w - 60)
					var y := rng.randf_range(30, h - 40)
					c.draw_colored_polygon(PackedVector2Array([Vector2(x, y), Vector2(x + 40, y - 8), Vector2(x + 56, y + 14), Vector2(x + 18, y + 26)]), Color(0.4, 0.38, 0.55, 0.5))
				# 바위틈의 번개 자국
				for i in 2:
					var q := Vector2(rng.randf_range(30, w - 30), 30)
					for k in 3:
						var n := q + Vector2(rng.randf_range(-20, 20), rng.randf_range(20, 40))
						c.draw_line(q, n, Color(1.8, 1.7, 0.5, 0.6), 2.5)
						q = n
				_box(c, 0, 0, w, 6, Color("8a86a0"))
		10:
			# 하늘 정원: 떠 있는 섬과 구름 발판
			if thin:
				for i in int(w / 30.0) + 1:
					var x := minf(i * 30.0 + 10.0, w - 10.0)
					c.draw_circle(Vector2(x, h * 0.5 + 2), 17, Color("c9c0e8"))
				for i in int(w / 30.0) + 1:
					var x := minf(i * 30.0 + 10.0, w - 10.0)
					c.draw_circle(Vector2(x, h * 0.5 - 2), 15, Color("ffffff"))
			else:
				var pts := PackedVector2Array([Vector2(-6, 0), Vector2(w + 6, 0), Vector2(w - 10, h * 0.5), Vector2(w * 0.7, h * 0.95), Vector2(w * 0.5, h * 1.25), Vector2(w * 0.3, h * 0.95), Vector2(10, h * 0.5)])
				c.draw_colored_polygon(pts, ink)
				var inner := PackedVector2Array()
				for q: Vector2 in pts:
					inner.append(Vector2(w * 0.5, h * 0.4) + (q - Vector2(w * 0.5, h * 0.4)) * 0.97)
				c.draw_polygon(inner, PackedColorArray([Color("a3784f"), Color("a3784f"), Color("7a5236"), Color("5a3a2a"), Color("4a2e22"), Color("5a3a2a"), Color("7a5236")]))
				for i in 10:
					var x := rng.randf_range(30, w - 30)
					var y := rng.randf_range(30, h * 0.7)
					c.draw_circle(Vector2(x, y), rng.randf_range(5, 10), Color("8a6440"))
				_grass(c, rng, w, 14)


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
