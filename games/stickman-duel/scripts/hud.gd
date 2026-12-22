class_name Hud
extends CanvasLayer
## 체력바, 무기 뽑기 카드, 메뉴, 결과 화면

const ROLL_T := [1.5, 2.0]
const HINT_T := 4.0  # 첫 라운드에 조작키를 보여주는 시간(초)
const INK := Color("1c1c2e")
const YEL := Color("ffcf4a")

class Face extends Control:
	var hud: Hud
	func _process(_d: float) -> void:
		queue_redraw()
	func _draw() -> void:
		hud.paint(self)

var game: Game
var font: Font
var face: Face
var menu: Control
var pause_box: Control
var result_box: Control
var opts := {}
var sound_btn: Button
var gfx_btn: Button
var toast_l: Label
var ban := ""
var ban_c := Color.WHITE
var ban_t := 9.0


func _ready() -> void:
	layer = 10
	font = load("res://fonts/Jua-Regular.ttf")
	face = Face.new()
	face.hud = self
	face.set_anchors_preset(Control.PRESET_FULL_RECT)
	face.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(face)
	_build_menu()
	pause_box = _center_box("잠깐 멈춤", [["계속하기", func() -> void:
		game.paused = false
		refresh()], ["메뉴로 나가기", func() -> void: game.to_menu()]])
	result_box = _center_box("", [["한 판 더", func() -> void: game.start_match(game.two_player)], ["메뉴로 나가기", func() -> void: game.to_menu()]])
	toast_l = _label("", 22, Color("ffe9b0"))
	toast_l.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	toast_l.grow_horizontal = Control.GROW_DIRECTION_BOTH
	toast_l.offset_top = -64
	toast_l.offset_bottom = -24
	toast_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	toast_l.modulate.a = 0.0
	add_child(toast_l)


## 화면 아래에 잠깐 뜨는 알림
func toast(s: String) -> void:
	toast_l.text = s
	toast_l.modulate.a = 1.0
	var tw := create_tween()
	tw.tween_interval(2.5)
	tw.tween_property(toast_l, "modulate:a", 0.0, 0.8)


func _style(bg: Color, edge: Color, drop := 5) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = edge
	s.set_border_width_all(3)
	s.border_width_bottom = 3 + drop
	s.set_corner_radius_all(14)
	s.content_margin_left = 20
	s.content_margin_right = 20
	s.content_margin_top = 8
	s.content_margin_bottom = 8 + drop
	return s


func _button(txt: String, bg: Color, size: int, cb: Callable) -> Button:
	var b := Button.new()
	b.text = txt
	b.add_theme_font_size_override("font_size", size)
	for n: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color"]:
		b.add_theme_color_override(n, INK)
	b.add_theme_stylebox_override("normal", _style(bg, INK))
	b.add_theme_stylebox_override("hover", _style(bg.lightened(0.25), INK))
	b.add_theme_stylebox_override("pressed", _style(bg.darkened(0.1), INK, 1))
	b.add_theme_stylebox_override("hover_pressed", _style(bg, INK, 1))
	var fs := _style(Color.TRANSPARENT, Color.WHITE, 0)
	fs.draw_center = false
	b.add_theme_stylebox_override("focus", fs)
	b.pressed.connect(func() -> void:
		game.sfx.play("tick")
		cb.call())
	return b


func _label(txt: String, size: int, col := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = txt
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", INK)
	l.add_theme_constant_override("outline_size", maxi(6, int(size / 4.0)))
	return l


func _build_menu() -> void:
	menu = Control.new()
	menu.set_anchors_preset(Control.PRESET_FULL_RECT)
	menu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(menu)
	var v := VBoxContainer.new()
	v.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	v.offset_left = 56
	v.offset_right = 530
	v.offset_top = 24
	v.offset_bottom = -24
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 10)
	menu.add_child(v)
	var t := _label("스틱맨\n랜덤 결투", 76)
	t.add_theme_constant_override("line_spacing", -10)
	v.add_child(t)
	v.add_child(_label("무기는 운에 맡기고, 승부는 실력으로!", 21, Color("ffe9b0")))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 12)
	v.add_child(row)
	var b1 := _button("혼자 하기", YEL, 30, func() -> void: game.start_match(false))
	var b2 := _button("둘이 하기", Color("7cc7ff"), 30, func() -> void: game.start_match(true))
	for b: Button in [b1, b2]:
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(b)
	_choice(v, "컴퓨터 실력", "level", [["쉬움", 0], ["보통", 1], ["어려움", 2]])
	_choice(v, "승리 점수", "goal", [["3점", 3], ["5점", 5], ["10점", 10]])
	_choice(v, "무기 뽑기", "every_round", [["매 라운드", true], ["경기 시작 때", false]])
	v.add_child(_label("혼자: A D 이동, W 점프(두 번 가능), S 숙이기\n벽 쪽으로 기대면 매달리고, 그때 점프하면 벽 점프\n마우스 왼쪽이나 F 공격, 오른쪽이나 G 필살기\n둘이: 1P는 WASD+F/G, 2P는 방향키+K/L\nEsc 멈춤, F11 전체 화면, M 소리", 17, Color("eef1ff")))
	sound_btn = _button("소리 켜짐", Color("d9def0"), 17, func() -> void:
		game.sfx.muted = not game.sfx.muted
		game.save()
		refresh())
	gfx_btn = _button("그래픽: 자동", Color("d9def0"), 17, func() -> void:
		game.gfx = (game.gfx + 1) % 3
		game.auto_low = false
		game.apply_gfx()
		game.save()
		refresh())
	var srow := HBoxContainer.new()
	srow.add_theme_constant_override("separation", 10)
	srow.add_child(sound_btn)
	srow.add_child(gfx_btn)
	v.add_child(srow)


func _choice(v: VBoxContainer, title: String, key: String, items: Array) -> void:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	var l := _label(title, 19)
	l.custom_minimum_size.x = 112
	row.add_child(l)
	opts[key] = []
	for it: Array in items:
		var b := _button(it[0], Color("d9def0"), 18, func() -> void:
			game.set(key, it[1])
			game.save()
			refresh())
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(b)
		opts[key].append([b, it[1]])
	v.add_child(row)


func _center_box(title: String, items: Array) -> Control:
	var c := CenterContainer.new()
	c.set_anchors_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 14)
	v.custom_minimum_size.x = 320
	c.add_child(v)
	var l := _label(title, 60)
	l.name = "T"
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(l)
	var gap := Control.new()
	gap.name = "Gap"
	v.add_child(gap)
	for it: Array in items:
		v.add_child(_button(it[0], YEL if it == items[0] else Color("d9def0"), 26, it[1]))
	c.hide()
	return c


func refresh() -> void:
	menu.visible = game.state == Game.S.MENU
	pause_box.visible = game.paused
	result_box.visible = game.state == Game.S.RESULT
	sound_btn.text = "소리 꺼짐" if game.sfx.muted else "소리 켜짐"
	gfx_btn.text = "그래픽: " + (["자동", "높음", "낮음"][game.gfx]) + (" (낮춤)" if game.gfx == 0 and game.low else "")
	for k: String in opts:
		for o: Array in opts[k]:
			var b: Button = o[0]
			b.add_theme_stylebox_override("normal", _style(YEL if game.get(k) == o[1] else Color("d9def0"), INK, 3))
	if result_box.visible:
		var w := 0 if game.score[0] > game.score[1] else 1
		var l: Label = result_box.find_child("T", true, false)
		l.text = "%s\n%d : %d" % [name_of(w) + " 최종 승리!" if game.two_player else ("최종 승리!" if w == 0 else "컴퓨터 승리"), game.score[0], game.score[1]]
		l.add_theme_color_override("font_color", Game.COLORS[w].lightened(0.45))
		var gap: Control = result_box.find_child("Gap", true, false)
		gap.custom_minimum_size.y = 250
	# 마우스로 싸울 때 버튼이 눌리지 않도록 포커스 해제
	var fo := get_viewport().gui_get_focus_owner()
	if fo:
		fo.release_focus()


func name_of(i: int) -> String:
	if game.two_player:
		return "빨강" if i == 0 else "파랑"
	return "나" if i == 0 else "컴퓨터"


func win_text(i: int) -> String:
	if game.two_player:
		return name_of(i) + " 승리!"
	return "이겼다!" if i == 0 else "졌다..."


func banner(s: String, c: Color) -> void:
	ban = s
	ban_c = c
	ban_t = 0.0


func _process(d: float) -> void:
	ban_t += d


## 룰렛에 지금 보이는 무기 번호. 점점 느려지다가 정해진 무기에서 멈춥니다.
func roll_index(i: int) -> int:
	var u := clampf(game.st / ROLL_T[i], 0.0, 1.0)
	var left := int(22.0 * pow(1.0 - u, 2.0) + 0.999) if u < 1.0 else 0
	return posmod(int(game.weapon[i]) + left * 5, Weapons.DATA.size())


func _text(c: Control, p: Vector2, s: String, size: int, col: Color, align := 0, out := 8) -> void:
	var w := font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	if align == 1:
		p.x -= w * 0.5
	elif align == 2:
		p.x -= w
	if out > 0:
		c.draw_string_outline(font, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, size, out, Color(INK, col.a))
	c.draw_string(font, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, size, col)


func _slab(c: Control, r: Rect2, sk: float, col: Color) -> void:
	if r.size.x < 1.0:
		return
	c.draw_colored_polygon(PackedVector2Array([r.position + Vector2(sk, 0), Vector2(r.end.x + sk, r.position.y), r.end, Vector2(r.position.x, r.end.y)]), col)


func paint(c: Control) -> void:
	var sz := c.size
	if game.state == Game.S.MENU:
		# 글자가 읽히도록 왼쪽을 어둡게
		var a := Color(0.08, 0.07, 0.18, 0.86)
		c.draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(470, 0), Vector2(470, sz.y), Vector2(0, sz.y)]), PackedColorArray([a, Color(a, 0.72), Color(a, 0.72), a]))
		c.draw_polygon(PackedVector2Array([Vector2(470, 0), Vector2(760, 0), Vector2(760, sz.y), Vector2(470, sz.y)]), PackedColorArray([Color(a, 0.72), Color(a, 0), Color(a, 0), Color(a, 0.72)]))
		if game.wins > 0:
			_text(c, Vector2(sz.x - 24, 40), "컴퓨터 상대 우승 %d번" % game.wins, 20, Color.WHITE, 2)
		return
	_bars(c, sz)
	if game.state == Game.S.ROLL:
		_roll(c, sz)
	elif game.state == Game.S.FIGHT and game.st >= game.lock_t() and game.st < game.lock_t() + 0.8:
		var k := (game.st - game.lock_t()) / 0.8
		_text(c, Vector2(sz.x * 0.5, sz.y * 0.42), "결투!", int(120 - 30 * k), Color(1, 0.85, 0.3, 1.0 - k * k), 1, 18)
	if game.state == Game.S.FIGHT and game.round_no == 1 and game.st < HINT_T:
		_hints(c, sz)
	if ban_t < 1.7 and game.state != Game.S.RESULT:
		var pop := 1.0 + 0.5 * maxf(0.0, 1.0 - ban_t * 7.0)
		_text(c, Vector2(sz.x * 0.5, sz.y * 0.3), ban, int(72 * pop), Color(ban_c, minf(1.0, (1.7 - ban_t) * 3.0)), 1, 16)
	if game.paused or game.state == Game.S.RESULT:
		c.draw_rect(Rect2(Vector2.ZERO, sz), Color(0.06, 0.05, 0.14, 0.6 if game.paused else 0.25))


func _bars(c: Control, sz: Vector2) -> void:
	var bw := minf(440.0, sz.x * 0.36)
	for i in 2:
		var f := game.fighters[i]
		var col := Game.COLORS[i]
		var left := i == 0
		var x := 28.0 if left else sz.x - 28.0 - bw
		var sk := 12.0 if left else -12.0
		var y := 22.0
		_slab(c, Rect2(x - 5, y - 5, bw + 10, 36), sk * 1.35, INK)
		_slab(c, Rect2(x, y, bw, 26), sk, Color("3a3450"))
		for q: Array in [[f.hp_lag, Color("fff0c0")], [f.hp, col]]:
			var w := bw * clampf(float(q[0]) / 100.0, 0.0, 1.0)
			_slab(c, Rect2(x + (0.0 if not left else bw - w), y, w, 26), sk, q[1])
			if q[1] == col:
				_slab(c, Rect2(x + (0.0 if not left else bw - w), y, w, 8), sk * 0.3, Color(1, 1, 1, 0.28))
		var tx := x + 4 if left else x + bw - 4
		var al := 0 if left else 2
		var reveal: bool = game.state != Game.S.ROLL or not game.roll_full or game.st >= ROLL_T[i]
		_text(c, Vector2(tx + sk, y + 21), name_of(i), 20, Color.WHITE, al, 7)
		# 무기 이름과 필살기 게이지
		if reveal:
			var wname: String = f.w["name"]
			_text(c, Vector2(tx, y + 57), wname, 22, (f.w["col"] as Color).lightened(0.3), al, 7)
			var nw := font.get_string_size(wname, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x + 14
			var gw := 130.0
			var gx := tx + nw if left else tx - nw - gw
			var ready := 1.0 - clampf(f.sp_cd / float(f.w["sp_cd"]), 0.0, 1.0)
			_slab(c, Rect2(gx - 3, y + 40, gw + 6, 20), sk * 0.4, INK)
			_slab(c, Rect2(gx, y + 43, gw * ready, 14), sk * 0.3, YEL if ready >= 1.0 else Color("8c86ad"))
			var label := "필살기 준비됨" if ready >= 1.0 else "필살기"
			_text(c, Vector2(gx + gw * 0.5, y + 56), label, 14, INK if ready >= 1.0 else Color.WHITE, 1, 0 if ready >= 1.0 else 4)
		_text(c, Vector2(sz.x * 0.5 + (-38 if left else 38), 56), str(game.score[i]), 50, col.lightened(0.35), 1, 12)
	_text(c, Vector2(sz.x * 0.5, 52), ":", 40, Color.WHITE, 1, 10)
	var left_t := ceili(maxf(0.0, minf(Game.SUDDEN, Game.SUDDEN + game.lock_t() - game.st))) if game.state == Game.S.FIGHT else int(Game.SUDDEN)
	_text(c, Vector2(sz.x * 0.5, 80), "서든데스" if game.sudden else "%d초 / %d점 먼저" % [left_t, game.goal], 17, Color("ff9a8a") if game.sudden or left_t < 10 else Color.WHITE, 1, 6)


## 첫 라운드 조작키 안내. "<", ">", "^", "v"는 화살표 그림으로 그립니다.
func _hints(c: Control, sz: Vector2) -> void:
	var a := clampf((HINT_T - game.st) / 0.4, 0.0, 1.0)
	if game.two_player:
		_hint_row(c, Vector2(sz.x * 0.25, sz.y - 64), [[["A", "D"], "이동"], [["W"], "점프"], [["S"], "숙이기"], [["F"], "공격"], [["G"], "필살기"]], Game.COLORS[0], a)
		_hint_row(c, Vector2(sz.x * 0.75, sz.y - 64), [[["<", ">"], "이동"], [["^"], "점프"], [["v"], "숙이기"], [["K"], "공격"], [["L"], "필살기"]], Game.COLORS[1], a)
	else:
		_hint_row(c, Vector2(sz.x * 0.5, sz.y - 64), [[["A", "D"], "이동"], [["W"], "점프"], [["S"], "숙이기"], [["마우스 왼쪽", "F"], "공격"], [["마우스 오른쪽", "G"], "필살기"]], Game.COLORS[0], a)


func _hint_row(c: Control, mid: Vector2, items: Array, edge: Color, a: float) -> void:
	var key_w := func(k: String) -> float:
		return maxf(34.0, font.get_string_size(k, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 18.0)
	var gap := 18.0
	var w := -gap
	for it: Array in items:
		for k: String in it[0]:
			w += key_w.call(k) + 5.0
		w += font.get_string_size(it[1], HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 3.0 + gap
	var box := _style(Color(INK, 0.82 * a), Color(edge, a), 0)
	box.draw(c.get_canvas_item(), Rect2(mid.x - w * 0.5 - 18, mid.y - 31, w + 36, 62))
	var cap := _style(Color(1, 0.96, 0.87, a), Color(0.55, 0.5, 0.68, a), 2)
	cap.set_corner_radius_all(7)
	var x := mid.x - w * 0.5
	for it: Array in items:
		for k: String in it[0]:
			var kw: float = key_w.call(k)
			cap.draw(c.get_canvas_item(), Rect2(x, mid.y - 18, kw, 37))
			var m := Vector2(x + kw * 0.5, mid.y - 1)
			var dir: Vector2 = {"<": Vector2.LEFT, ">": Vector2.RIGHT, "^": Vector2.UP, "v": Vector2.DOWN}.get(k, Vector2.ZERO)
			if dir != Vector2.ZERO:
				var side := dir.orthogonal() * 8.0
				c.draw_colored_polygon(PackedVector2Array([m + dir * 8.0, m - dir * 6.0 + side, m - dir * 6.0 - side]), Color(INK, a))
			else:
				_text(c, m + Vector2(0, 7), k, 19, Color(INK, a), 1, 0)
			x += kw + 5.0
		_text(c, Vector2(x + 3.0, mid.y + 6), it[1], 19, Color(1, 1, 1, a), 0, 0)
		x += font.get_string_size(it[1], HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + 3.0 + gap


func _roll(c: Control, sz: Vector2) -> void:
	var map_name: String = Arena.MAPS[game.arena.map]["name"]
	_text(c, Vector2(sz.x * 0.5, sz.y - 34), map_name, 30, Color.WHITE, 1, 10)
	if not game.roll_full:
		_text(c, Vector2(sz.x * 0.5, sz.y * 0.4), "%d라운드" % game.round_no, 76, Color.WHITE, 1, 16)
		return
	var out := clampf((game.st - 3.05) / 0.25, 0.0, 1.0)
	c.draw_rect(Rect2(Vector2.ZERO, sz), Color(0.06, 0.05, 0.14, 0.5 * (1.0 - out)))
	_text(c, Vector2(sz.x * 0.5, sz.y * 0.22), "무기 뽑기", 46, Color(1, 1, 1, 1.0 - out), 1, 12)
	var cw := minf(330.0, sz.x * 0.4)
	for i in 2:
		var done: bool = game.st >= ROLL_T[i]
		var w := Weapons.DATA[roll_index(i)]
		var col := Game.COLORS[i]
		var slide := out * out * 700.0 * (-1 if i == 0 else 1)
		var pop := maxf(0.0, 1.0 - (game.st - ROLL_T[i]) * 5.0) * 10.0 if done else 0.0
		var r := Rect2(sz.x * 0.5 + (-cw - 18 if i == 0 else 18.0) + slide, sz.y * 0.27, cw, 300).grow(pop)
		var sb := _style(Color("fff6df") if done else Color("e3def0"), INK, 7)
		sb.draw(c.get_canvas_item(), r)
		var top := StyleBoxFlat.new()
		top.bg_color = col
		top.corner_radius_top_left = 11
		top.corner_radius_top_right = 11
		top.draw(c.get_canvas_item(), Rect2(r.position + Vector2(3, 3), Vector2(r.size.x - 6, 40)))
		var mx := r.get_center().x
		_text(c, Vector2(mx, r.position.y + 32), name_of(i), 24, Color.WHITE, 1, 6)
		c.draw_circle(Vector2(mx, r.position.y + 128), 72, (w["col"] as Color).lightened(0.35))
		# 무기 그림을 원 안에 맞춤
		var ext: Array = {"bow": [-14.0, 44.0], "flail": [-14.0, 92.0], "bomb": [-2.0, 28.0], "boom": [0.0, 34.0], "spear": [-40.0, 116.0], "rocket": [-38.0, 56.0], "shotgun": [-24.0, 54.0], "hook": [-14.0, 38.0], "laser": [-10.0, 50.0], "ice": [-28.0, 84.0], "zap": [-28.0, 82.0], "hole": [-28.0, 82.0], "hammer": [-14.0, 96.0], "scythe": [-30.0, 98.0], "glove": [-4.0, 32.0], "flame": [-30.0, 60.0], "minigun": [-24.0, 60.0], "poison": [-2.0, 28.0], "pan": [-16.0, 72.0], "guitar": [-24.0, 94.0], "fish": [-10.0, 88.0], "shuriken": [-4.0, 28.0], "sniper": [-30.0, 78.0], "bubble": [-12.0, 50.0], "katana": [-18.0, 94.0], "trident": [-40.0, 116.0], "umbrella": [-18.0, 80.0], "yoyo": [-4.0, 28.0], "magnet": [-4.0, 44.0], "clock": [-8.0, 38.0], "shield": [-4.0, 34.0], "drill": [-14.0, 76.0], "fan": [-2.0, 46.0], "card": [-4.0, 30.0], "web": [-10.0, 42.0], "megaphone": [-8.0, 46.0], "chicken": [-4.0, 78.0], "rod": [-20.0, 74.0], "nunchaku": [-6.0, 60.0], "gravity": [-28.0, 82.0], "flute": [-8.0, 52.0], "banana": [-6.0, 30.0], "hat": [-10.0, 40.0], "chainsaw": [-12.0, 78.0], "vampire": [-28.0, 76.0], "snowball": [-6.0, 26.0], "meteor": [-28.0, 84.0], "water": [-10.0, 50.0], "firework": [-24.0, 76.0], "pickaxe": [-14.0, 92.0]}.get(w["id"], [-14.0, 84.0])
		var span: float = ext[1] - ext[0]
		var s := minf(175.0 / span, 1.55 if w["id"] == "bow" else 2.3)
		var ang := -0.5 if i == 0 else PI + 0.5
		var flip := 1.0 if i == 0 else -1.0
		var dv := Vector2.from_angle(ang)
		var o: Vector2 = Vector2(mx, r.position.y + 128) - dv * (ext[0] + span * 0.5) * s
		c.draw_set_transform_matrix(Transform2D(dv * s, Vector2(-dv.y, dv.x) * flip * s, o))
		Weapons.paint(c, w["id"], game.combat.time)
		if w["id"] == "flail":
			for k in 4:
				c.draw_circle(Vector2(24 + k * 10, 0), 4, Weapons.STEEL_D)
			for k in 8:
				var q := Vector2.from_angle(TAU * k / 8.0)
				c.draw_colored_polygon(PackedVector2Array([Vector2(76, 0) + q * 12 + q.orthogonal() * 5, Vector2(76, 0) + q * 24, Vector2(76, 0) + q * 12 - q.orthogonal() * 5]), INK)
			c.draw_circle(Vector2(76, 0), 16, INK)
			c.draw_circle(Vector2(76, 0), 13, Color("7d73a0"))
			c.draw_circle(Vector2(72, -4), 5, Color("b9b0dc"))
		c.draw_set_transform_matrix(Transform2D.IDENTITY)
		_text(c, Vector2(mx, r.position.y + 244), w["name"], 36, INK, 1, 0)
		if done:
			_text(c, Vector2(mx, r.position.y + 274), "필살기: " + str(w["sp"]), 19, Color("5a4a7a"), 1, 0)
