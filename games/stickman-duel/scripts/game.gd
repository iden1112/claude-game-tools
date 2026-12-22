class_name Game
extends Node2D
## 게임 진행: 메뉴 → 무기 뽑기 → 결투 → 라운드 결과 → 경기 결과

enum S {MENU, ROLL, FIGHT, END, RESULT}
const H := 1.0 / 120.0
const COLORS: Array[Color] = [Color("ee4b45"), Color("3d8bf2")]
const SUDDEN := 40.0

var state := S.MENU
var paused := false
var arena: Arena
var backdrop: Backdrop
var combat: Combat
var fx: Fx
var sfx: Sfx
var hud: Hud
var cam: Camera2D
var body_view: Node2D
var fighters: Array[Fighter] = []
var brains: Array = [null, null]

# 설정(메뉴에서 바꿈)
var two_player := false
var level := 1
var goal := 5
var every_round := true
var gfx := 0           # 그래픽: 0 자동, 1 높음, 2 낮음
var auto_low := false  # 자동일 때 느려서 낮음으로 바꿨는지(저장됨)

var weapon := [0, 0]
var score := [0, 0]
var wins := 0
var round_no := 0
var st := 0.0          # 현재 상태에 머문 시간
var roll_full := true  # 룰렛을 돌리는 라운드인지
var winner := -1
var awarded := false
var last_map := -1
var slowmo := 0.0
var stop := 0.0
var acc := 0.0
var shake_v := 0.0
var sudden := false
var testing := false
var last_tick := -1
var env: Environment
var low := false       # 지금 낮은 그래픽인지
var fps_t := 0.0       # 프레임 속도 재는 구간 길이
var fps_n := 0
var fps_wait := 2.5    # 시작 직후 로딩 끊김은 세지 않음


func _ready() -> void:
	randomize()
	backdrop = Backdrop.new()
	add_child(backdrop)
	arena = Arena.new()
	arena.game = self
	add_child(arena)
	body_view = Node2D.new()
	body_view.draw.connect(_draw_bodies)
	add_child(body_view)
	combat = Combat.new()
	combat.game = self
	add_child(combat)
	fx = Fx.new()
	fx.set_meta("font", load("res://fonts/Jua-Regular.ttf"))
	add_child(fx)
	sfx = Sfx.new()
	add_child(sfx)
	cam = Camera2D.new()
	cam.position = Vector2(800, 480)
	add_child(cam)
	cam.make_current()
	env = Environment.new()
	env.background_mode = Environment.BG_CANVAS
	env.background_canvas_max_layer = 5
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.05
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	hud = Hud.new()
	hud.game = self
	add_child(hud)
	_load()
	apply_gfx()
	to_menu()
	var args := OS.get_cmdline_user_args()
	if "--selftest" in args or "--shots" in args or Array(args).any(func(x: String) -> bool: return x.begins_with("--bench=")):
		var t: Node = load("res://scripts/selftest.gd").new()
		t.set("game", self)
		t.set("shots", "--shots" in args)
		add_child(t)


func _load() -> void:
	var c := ConfigFile.new()
	if c.load("user://settings.cfg") == OK:
		level = c.get_value("g", "level", 1)
		goal = c.get_value("g", "goal", 5)
		# 예전 버전이 저장한 값은 무시하고 "매 라운드"를 기본으로 씀
		if c.get_value("g", "version", 1) >= 2:
			every_round = c.get_value("g", "every_round", true)
		wins = c.get_value("g", "wins", 0)
		sfx.muted = c.get_value("g", "muted", false)
		gfx = c.get_value("g", "gfx", 0)
		auto_low = c.get_value("g", "auto_low", false)


func save() -> void:
	if testing:
		return
	var c := ConfigFile.new()
	for k: String in ["level", "goal", "every_round", "wins", "gfx", "auto_low"]:
		c.set_value("g", k, get(k))
	c.set_value("g", "version", 2)
	c.set_value("g", "muted", sfx.muted)
	c.save("user://settings.cfg")


## 그래픽 품질 적용. 낮음: 빛 번짐·HDR·계단 방지를 끄고, 기본 해상도(1280x720)로 그린 뒤 늘려서 보여 줌
func apply_gfx() -> void:
	var l := gfx == 2 or (gfx == 0 and auto_low)
	low = l
	env.glow_enabled = not l
	var vp := get_viewport()
	vp.use_hdr_2d = not l
	vp.msaa_2d = Viewport.MSAA_DISABLED if l else Viewport.MSAA_2X
	get_tree().root.content_scale_mode = Window.CONTENT_SCALE_MODE_VIEWPORT if l else Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	fx.low = l
	backdrop.air.low = l
	fps_t = 0.0
	fps_n = 0
	fps_wait = 2.5


## 자동 모드: 3초 동안 평균 45프레임이 안 나오면 낮은 그래픽으로 바꿈
func _watch_fps(d: float) -> void:
	if gfx != 0 or auto_low or testing or paused:
		return
	if fps_wait > 0.0:
		fps_wait -= d
		return
	if d > 0.5:  # 탭을 내렸다 올린 것 같은 큰 끊김은 무시
		return
	fps_t += d
	fps_n += 1
	if fps_t >= 3.0:
		if fps_n / fps_t < 45.0:
			auto_low = true
			apply_gfx()
			save()
			hud.refresh()
			hud.toast("렉이 걸려서 그래픽을 낮췄어요")
		fps_t = 0.0
		fps_n = 0


func to_menu() -> void:
	state = S.MENU
	paused = false
	weapon = [randi() % Weapons.DATA.size(), randi() % Weapons.DATA.size()]
	_setup_round()
	brains = [Ai.new(fighters[0], 1), Ai.new(fighters[1], 1)]
	hud.refresh()


func start_match(two: bool) -> void:
	two_player = two
	score = [0, 0]
	round_no = 0
	save()
	next_round()


func next_round() -> void:
	round_no += 1
	roll_full = round_no == 1 or every_round
	if roll_full:
		# 바로 전 라운드와 같은 무기는 나오지 않음
		var n := Weapons.DATA.size()
		for i in 2:
			weapon[i] = (int(weapon[i]) + 1 + randi() % (n - 1)) % n
	_setup_round()
	brains = [null, null if two_player else Ai.new(fighters[1], level)]
	state = S.ROLL
	st = 0.0
	last_tick = -1
	hud.refresh()


func _setup_round(map := -1) -> void:
	if map < 0:
		map = randi() % Arena.MAPS.size()
		if map == last_map:
			map = (map + 1) % Arena.MAPS.size()
	last_map = map
	arena.load_map(map)
	backdrop.set_theme(map)
	combat.clear()
	fx.bits.clear()
	fighters.clear()
	for i in 2:
		var f := Fighter.new()
		f.setup(self, i, Vector2(arena.spawn[i], arena.spawn_y), weapon[i], COLORS[i])
		f.sp_cd = 1.5
		fighters.append(f)
	fighters[0].foe = fighters[1]
	fighters[1].foe = fighters[0]
	st = 0.0
	winner = -1
	awarded = false
	sudden = false
	slowmo = 0.0
	stop = 0.0


func shake(v: float) -> void:
	shake_v = maxf(shake_v, v)


func _keys(f: Fighter, left: Array, right: Array, up: Array, down: Array, atk: Array, sp: Array) -> void:
	var on := func(ks: Array) -> bool:
		for k: int in ks:
			if Input.is_physical_key_pressed(k):
				return true
		return false
	f.ix = int(on.call(right)) - int(on.call(left))
	f.up = on.call(up)
	f.dn = on.call(down)
	f.atk = on.call(atk)
	f.sp = on.call(sp)


func _read_input() -> void:
	for i in 2:
		if brains[i]:
			brains[i].think(H)
		elif testing:
			pass
		elif two_player and i == 0:
			_keys(fighters[0], [KEY_A], [KEY_D], [KEY_W], [KEY_S], [KEY_F], [KEY_G])
		elif two_player:
			_keys(fighters[1], [KEY_LEFT], [KEY_RIGHT], [KEY_UP], [KEY_DOWN], [KEY_K, KEY_KP_1], [KEY_L, KEY_KP_2])
		else:
			_keys(fighters[0], [KEY_A, KEY_LEFT], [KEY_D, KEY_RIGHT], [KEY_W, KEY_UP, KEY_SPACE], [KEY_S, KEY_DOWN], [KEY_F, KEY_J], [KEY_G, KEY_K])
			fighters[0].atk = fighters[0].atk or Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
			fighters[0].sp = fighters[0].sp or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)


func _physics_process(_d: float) -> void:
	if paused or testing:
		return
	var k := 1.0
	if stop > 0.0:
		stop -= H
		k = 0.06
	elif slowmo > 0.0:
		slowmo -= H
		k = 0.35
	acc += k
	while acc >= 1.0:
		acc -= 1.0
		step()


func step() -> void:
	st += H
	arena.step(H)
	# 무기 뽑기 중, 그리고 첫 라운드 조작키 안내가 떠 있는 동안은 아무도 못 움직임
	if state == S.ROLL or hint_lock():
		for f in fighters:
			f.ix = 0
			f.up = false
			f.dn = false
			f.atk = false
			f.sp = false
		if state == S.ROLL:
			_roll_tick()
		elif st + H >= lock_t():
			sfx.play("go", -3.0)
	elif state == S.RESULT:
		for f in fighters:
			f.ix = 0
			f.atk = false
			f.sp = false
			f.up = f.alive and f.grounded and randf() < 0.03
	else:
		_read_input()
	for f in fighters:
		f.step()
	_contacts()
	combat.step(H)
	fx.step(H)
	_hazards()
	_rules()


func hint_lock() -> bool:
	return state == S.FIGHT and lock_t() > 0.0 and st < lock_t()


## 첫 라운드는 조작키 안내 시간만큼 늦게 시작(제한 시간도 그만큼 늘어남)
func lock_t() -> float:
	return Hud.HINT_T if round_no == 1 and not testing else 0.0


func _roll_tick() -> void:
	var n := hud.roll_index(0)
	if roll_full and n != last_tick and st < hud.ROLL_T[1]:
		last_tick = n
		sfx.play("tick", -12.0)
	for i in 2:
		if roll_full and st >= hud.ROLL_T[i] and st - H < hud.ROLL_T[i]:
			sfx.play("pick", -2.0)
	if st > (3.3 if roll_full else 1.0):
		state = S.FIGHT
		st = 0.0
		if lock_t() <= 0.0:
			sfx.play("go", -3.0)


## 무기와 몸, 무기와 무기의 충돌
func _contacts() -> void:
	for f in fighters:
		var e := f.foe
		if not f.alive or not f.armed or not e.alive or f.disarm > 0.0 or f.burrow > 0.0 or e.burrow > 0.0:
			continue
		# 전기톱 폭주 돌진: 붙어 있는 동안 여러 번 갈아버림
		if f.grind > 0.0 and f.can_act():
			var gq := (e.pos[Fighter.NECK] + e.pos[Fighter.HIP]) * 0.5
			if f.hit_cd <= 0.0 and gq.distance_to(f.pos[Fighter.TIP]) < 70:
				f.hit_cd = 0.08
				e.hurt(4.5, Vector2(signf(f.dash_v.x) * 160, -140), gq)
				fx.sparks(f.pos[Fighter.TIP], Vector2.UP, 8, Color(2.4, 1.6, 0.6))
		if f.dash > 0.0 and f.dash_dmg > 0.0:
			var q := (e.pos[Fighter.NECK] + e.pos[Fighter.HIP]) * 0.5
			if q.distance_to((f.pos[Fighter.NECK] + f.pos[Fighter.HIP]) * 0.5) < 52:
				var dm := f.dash_dmg
				f.dash_dmg = 0.0
				f.dash = 0.01
				e.hurt(dm, f.dash_v.normalized() * 800 + Vector2(0, -320), q)
				continue
		# 수리검 필살기: 왼손 단검
		if f.dagger > 0.0 and f.dagger_hit and f.can_act():
			var dt := f.dagger_tip()
			for q: Vector2 in [dt, f.pos[Fighter.HL].lerp(dt, 0.5)]:
				var dn := e.near(q)
				if dn.x < 10.0:
					f.dagger_hit = false
					var dk := (Vector2.from_angle(f.aim) + Vector2(0, -0.45)).normalized()
					e.hurt(18, dk * 560, q, dn.y > 0.5)
					fx.sparks(q, dk, 10, Color(2.2, 2.3, 2.6))
					break
		if f.w["kind"] == "ranged" or not f.can_act():
			continue
		var tip := f.pos[Fighter.TIP]
		var hand := f.pos[Fighter.HR]
		var flail: bool = f.w["kind"] == "flail"
		# 칼끼리 부딪힘
		if f.swinging() and f.clash_cd <= 0.0 and e.armed and e.w["kind"] not in ["ranged", "flail"] and not flail and e.stun <= 0.0:
			var x: Variant = Geometry2D.segment_intersects_segment(hand, tip, e.pos[Fighter.HR], e.pos[Fighter.TIP])
			if x != null and e.swinging():
				var at: Vector2 = x
				f.clash_cd = 0.4
				e.clash_cd = 0.4
				f.hit_cd = 0.18
				e.hit_cd = 0.18
				f.push(Vector2(-f.face * 330, -80))
				e.push(Vector2(-e.face * 330, -80))
				fx.sparks(at, Vector2.ZERO, 22, Color(2.6, 2.1, 1.0), 700)
				fx.flash(at, 34, Color(2.6, 2.4, 1.8))
				sfx.play("clang")
				shake(6)
				stop = 0.05
				continue
		if f.hit_cd > 0.0:
			continue
		var reach := 15.0 if flail else (9.0 if f.w["id"] == "hammer" else 5.0)
		for k: float in ([1.0] if flail else [1.0, 0.8, 0.6, 0.4, 0.2]):
			var p := hand.lerp(tip, k)
			var n := e.near(p)
			if n.x > reach:
				continue
			var v := f.vel(Fighter.HR).lerp(f.vel(Fighter.TIP), k)
			var spd := (v - e.vel(Fighter.NECK)).length()
			var act := f.swinging()
			if not act and spd < 650.0:
				continue
			var m := clampf(spd / 1500.0, 0.3, 1.25)
			m = maxf(m, 0.8) * f.power if act else m * 0.45
			if f.whirl > 0.0:
				m = 0.55
			if f.rage > 0.0:
				m *= 1.4
			f.hit_cd = 0.3 if f.whirl > 0.0 else 0.45
			var dir := (v.normalized() * 0.45 + Vector2.from_angle(f.aim) * 0.7 + Vector2(0, -0.38)).normalized()
			var hp0 := e.hp
			e.hurt(float(f.w["dmg"]) * m, dir * float(f.w["kb"]) * maxf(m, 0.5), p, n.y > 0.5)
			# 프라이팬 강타: 제대로 맞으면 기절
			if f.bonk > 0.0 and e.alive and e.hp < hp0:
				f.bonk = 0.0
				e.stun = maxf(e.stun, 1.5)
				fx.ring(e.pos[Fighter.HEAD], 60, Color(2.4, 2.2, 1.0), 0.3)
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "기절!", Color("ffe08a"), 30)
				sfx.play("clang", 2.0)
			if f.w["id"] == "scythe":
				f.heal(float(f.w["dmg"]) * m * 0.2)
			break


func _hazards() -> void:
	for f in fighters:
		var y := f.pos[Fighter.HIP].y
		if y > arena.lava_y - 24 and f.lava_cd <= 0.0:
			f.lava_cd = 0.5
			fx.sparks(f.pos[Fighter.HIP], Vector2.UP, 26, Color(2.5, 1.2, 0.3), 750)
			sfx.play("boom", -8.0)
			if f.alive:
				f.hurt(22, Vector2.ZERO, f.pos[Fighter.HIP])
				f.set_vy(-1180)
				f.jumps = 1
		if y > arena.kill_y and f.alive:
			f.die()


func _rules() -> void:
	if state == S.MENU:
		if winner >= 0 or not (fighters[0].alive and fighters[1].alive):
			if st > 900.0 or awarded:
				return
			awarded = true
			var tw := create_tween()
			tw.tween_interval(2.2)
			tw.tween_callback(func() -> void:
				if state == S.MENU:
					to_menu())
		return
	if state == S.FIGHT:
		if st > SUDDEN + lock_t():
			if not sudden:
				sudden = true
				hud.banner("서든데스!", Color("ff6b5e"))
				sfx.play("ko", -4.0)
			for f in fighters:
				if f.alive:
					f.hp -= 5.0 * H
					if f.hp <= 0.0:
						f.die()
		if not (fighters[0].alive and fighters[1].alive):
			state = S.END
			st = 0.0
	elif state == S.END:
		# 동시에 쓰러질 수 있으니 잠깐 기다렸다가 판정
		if not awarded and st > 0.7:
			awarded = true
			var a := fighters[0].alive
			var b := fighters[1].alive
			winner = 0 if a and not b else (1 if b and not a else -1)
			if winner >= 0:
				score[winner] += 1
				hud.banner(hud.win_text(winner), COLORS[winner].lightened(0.25))
				sfx.play("win", -4.0)
			else:
				hud.banner("무승부", Color.WHITE)
		if st > 2.5:
			if score[0] >= goal or score[1] >= goal:
				state = S.RESULT
				st = 0.0
				if not two_player and score[0] > score[1]:
					wins += 1
				save()
				hud.refresh()
			else:
				next_round()


func on_hit(f: Fighter, dmg: float, kb: Vector2, at: Vector2, head: bool) -> void:
	var big := dmg >= 18.0
	fx.sparks(at, kb, 8 + int(dmg * 0.6), Weapons.glow(f.color.lightened(0.25), 1.5), 420 + dmg * 14)
	fx.flash(at, 12 + dmg * 1.1, Color(2.4, 2.3, 2.0), 0.1)
	if dmg >= 3.0:
		fx.word(at + Vector2(0, -26), str(roundi(dmg)) + (" 머리!" if head else ""), Color("ffe15a") if head else Color.WHITE, 20 + minf(dmg, 30) * 0.6)
	sfx.play("heavy" if big else "hit", -3.0 if dmg >= 3.0 else -10.0)
	shake(3 + dmg * 0.35 if dmg >= 3.0 else 1.5)
	if dmg > 8.0:
		stop = maxf(stop, minf(0.1, dmg * 0.003))


func on_death(f: Fighter) -> void:
	slowmo = 0.9
	shake(18)
	sfx.play("ko")
	var p := f.pos[Fighter.NECK]
	fx.ring(p, 170, Weapons.glow(f.color, 1.8), 0.5)
	fx.sparks(p, Vector2.ZERO, 34, Weapons.glow(f.color.lightened(0.2), 1.7), 900)
	fx.chips(p, 16, f.color)


func _process(d: float) -> void:
	_watch_fps(d)
	_camera(d)
	body_view.queue_redraw()


func _camera(d: float, snap := false) -> void:
	var vp := get_viewport_rect().size
	var a := fighters[0].pos[Fighter.NECK]
	var b := fighters[1].pos[Fighter.NECK]
	for f in fighters:
		# 떨어진 선수는 화면이 쫓아가지 않음
		if f.pos[Fighter.NECK].y > 900:
			if f.idx == 0: a = b
			else: b = a
	a = a.clamp(Vector2(60, -160), Vector2(1540, 820))
	b = b.clamp(Vector2(60, -160), Vector2(1540, 820))
	var mid := (a + b) * 0.5 + Vector2(0, 10)
	var z := clampf(minf(vp.x / (absf(a.x - b.x) + 560.0), vp.y / (absf(a.y - b.y) + 430.0)), 0.52, 1.35)
	if state == S.MENU:
		z = minf(z, 0.95)
		mid.x -= vp.x * 0.2 / z
	if state == S.RESULT and winner >= 0:
		mid = fighters[winner].pos[Fighter.NECK] + Vector2(0, 35)
		z = 1.5
	var k := 1.0 if snap else 1.0 - exp(-d * 4.5)
	cam.position = cam.position.lerp(mid, k)
	var nz := lerpf(cam.zoom.x, z, k)
	cam.zoom = Vector2(nz, nz)
	shake_v = move_toward(shake_v, 0.0, d * 45.0)
	cam.offset = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * shake_v / nz
	backdrop.follow(cam.position + cam.offset * 2.0, nz, vp)


func _draw_bodies() -> void:
	for f in fighters:
		# 발밑 그림자
		var hip := f.pos[Fighter.HIP]
		var top := arena.top_below(hip.x, hip.y)
		if top < 9000.0:
			var u := clampf(1.0 - (top - hip.y - 40) / 320.0, 0.0, 1.0)
			if u > 0.0:
				body_view.draw_set_transform(Vector2(hip.x, top + 2), 0.0, Vector2(1, 0.22))
				body_view.draw_circle(Vector2.ZERO, 34.0 * (0.5 + 0.5 * u), Color(0.05, 0.03, 0.12, 0.35 * u))
				body_view.draw_set_transform(Vector2.ZERO)
	for f in fighters:
		f.draw(body_view)


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_ESCAPE:
				if state != S.MENU and state != S.RESULT:
					paused = not paused
					hud.refresh()
			KEY_F11:
				var full := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
				DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if full else DisplayServer.WINDOW_MODE_FULLSCREEN)
			KEY_M:
				sfx.muted = not sfx.muted
				save()
				hud.refresh()
