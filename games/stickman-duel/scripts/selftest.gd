extends Node
## 개발용. 게임에는 쓰이지 않습니다.
##   godot --headless --path . -- --selftest   AI끼리 대전시켜 무기별 승률 출력
##   godot --path . -- --shots                 화면을 user://shots 에 저장

var game: Game
var shots := false
var falls := [0, 0]
var lose := []


func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--bench="):
			_bench(int(arg.substr(8)))
			return
	game.testing = true
	for i in Arena.MAPS.size():
		lose.append([0, 0])
	if "--wall" in OS.get_cmdline_user_args():
		_wall()
	elif "--drift" in OS.get_cmdline_user_args():
		_drift()
	elif shots:
		_shots()
	else:
		_sim()


func _fight(a: int, b: int, map: int) -> Dictionary:
	game.state = Game.S.FIGHT
	game.weapon = [a, b]
	game._setup_round(map)
	game.brains = [Ai.new(game.fighters[0], 2), Ai.new(game.fighters[1], 2)]
	var n := 0
	var bad := false
	while game.state == Game.S.FIGHT and n < 120 * 70:
		game.step()
		n += 1
		for f in game.fighters:
			if not f.pos[0].is_finite() or f.pos[Fighter.HEAD].distance_to(f.pos[Fighter.HIP]) > 130:
				bad = true
	var res := -1
	if game.fighters[0].alive != game.fighters[1].alive:
		res = 0 if game.fighters[0].alive else 1
	var fell := 0
	lose[map][0 if res == 1 else 1] += int(res >= 0)
	for f in game.fighters:
		if not f.alive and f.pos[Fighter.HIP].y > game.arena.kill_y - 30:
			fell = 1
			falls[f.idx] += 1
	return {"w": res, "t": n / 120.0, "bad": bad, "fell": fell}


func _sim() -> void:
	game.sfx.muted = true
	var n := Weapons.DATA.size()
	var win := []
	var tot := []
	win.resize(n)
	tot.resize(n)
	win.fill(0.0)
	tot.fill(0)
	var time := 0.0
	var cnt := 0
	var bad := 0
	var fell := 0
	var draws := 0
	var left := 0
	var t0 := Time.get_ticks_msec()
	# --part=k/N: 여러 프로그램이 나눠서 돌릴 때 이 몫만
	var part := 0
	var parts := 1
	# --only=무기id: 그 무기가 나오는 경기만
	var only := -1
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--part="):
			var kv := arg.substr(7).split("/")
			part = int(kv[0])
			parts = int(kv[1])
		elif arg.begins_with("--only="):
			only = Weapons.index_of(arg.substr(7))
	var k := -1
	for a in n:
		for b in n:
			if a == b or (only >= 0 and a != only and b != only):
				continue
			k += 1
			if k % parts != part:
				continue
			var r := _fight(a, b, cnt % Arena.MAPS.size())
			cnt += 1
			time += r["t"]
			bad += int(r["bad"])
			fell += r["fell"]
			tot[a] += 1
			tot[b] += 1
			if r["w"] < 0:
				draws += 1
				win[a] += 0.5
				win[b] += 0.5
			else:
				win[a if r["w"] == 0 else b] += 1.0
				left += 1 if r["w"] == 0 else 0
	print("경기 %d, 평균 %.1f초, 낙사 %d, 무승부 %d, 왼쪽승 %d, 자세이상 %d, 걸린시간 %dms" % [cnt, time / cnt, fell, draws, left, bad, Time.get_ticks_msec() - t0])
	print("낙사 왼/오 ", falls, "  맵별 패배 왼/오 ", lose)
	for i in n:
		print("%-10s %d%%" % [Weapons.DATA[i]["id"], roundi(100.0 * win[i] / maxf(1.0, tot[i]))])
		print("RAW %s %.1f %d" % [Weapons.DATA[i]["id"], win[i], tot[i]])
	get_tree().quit()


func _snap(nm: String) -> void:
	for i in 3:
		await get_tree().process_frame
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.convert(Image.FORMAT_RGB8)
	img.linear_to_srgb()
	img.save_png("user://shots/%s.png" % nm)


func _shots() -> void:
	game.sfx.muted = true
	DirAccess.make_dir_recursive_absolute("user://shots")
	seed(7)
	for i in 160:
		game.step()
	game._camera(0, true)
	await _snap("0_menu")
	game.start_match(false)
	game.brains[0] = Ai.new(game.fighters[0], 2)
	while game.st < 2.6:
		game.step()
	game._camera(0, true)
	await _snap("1_roll")
	var pairs := [["sword", "hammer"], ["rocket", "flail"], ["laser", "ice"], ["hole", "zap"], ["hook", "shotgun"], ["scythe", "glove"], ["flame", "minigun"], ["poison", "scythe"], ["glove", "flame"], ["minigun", "poison"], ["katana", "pan"], ["guitar", "fish"], ["shuriken", "sniper"], ["bubble", "katana"], ["pan", "bubble"], ["fish", "guitar"], ["sniper", "shuriken"], ["trident", "umbrella"], ["umbrella", "rocket"], ["yoyo", "magnet"], ["clock", "shield"], ["drill", "fan"], ["card", "web"], ["megaphone", "chicken"], ["fan", "yoyo"], ["rod", "nunchaku"], ["gravity", "flute"], ["banana", "hat"], ["chainsaw", "vampire"], ["flute", "rod"], ["hat", "chainsaw"]]
	for m in pairs.size():
		game.state = Game.S.FIGHT
		game.weapon = [Weapons.index_of(pairs[m][0]), Weapons.index_of(pairs[m][1])]
		game._setup_round(m % Arena.MAPS.size())
		game.brains = [Ai.new(game.fighters[0], 2), Ai.new(game.fighters[1], 2)]
		for q in 2:
			for i in 200 + q * 130:
				if game.state == Game.S.FIGHT:
					game.step()
			game._camera(0, true)
			game.shake_v = 0
			if q == 1 and game.fighters[0].can_act():
				game.combat.special(game.fighters[0])
				for i in 45:
					game.step()
			await _snap("%d_map%d_%d" % [m + 2, m, q])
	game.score = [5, 2]
	game.state = Game.S.RESULT
	game._setup_round(0)
	game.winner = 0
	for i in 60:
		game.step()
	game._camera(0, true)
	game.hud.refresh()
	await _snap("8_result")
	get_tree().quit()


## 벽에 기댔을 때 미끄러지는 속도, 벽 점프로 절벽 위까지 올라오는지 확인
func _wall() -> void:
	game.sfx.muted = true
	for map in Arena.MAPS.size():
		for side: int in [1, -1]:
			game.weapon = [0, 0]
			game._setup_round(map)
			game.state = Game.S.FIGHT
			game.brains = [null, null]
			var f := game.fighters[0]
			var r: Rect2 = game.arena.plats[0].rect
			var x := r.position.x - 16 if side == 1 else r.end.x + 16
			f.teleport(Vector2(x, r.position.y + 20 + minf(130, r.size.y * 0.35)) - f.pos[Fighter.HIP])
			f.jumps = 0
			f.ix = side
			for i in 26:
				game.step()
			var slide := f.vel(Fighter.HIP).y
			var lean := f.leaning
			var n := 0
			for i in 600:
				f.up = f.wall != 0 and not f._up_was and f.vel(Fighter.HIP).y > 0.0
				n += int(f.up)
				game.step()
				if f.grounded or not f.alive:
					break
			print("맵%d 방향%d: 기댐 %s, 미끄럼 %d, 벽점프 %d번, 위로 올라옴 %s, 체력 %d" % [map, side, lean, slide, n, f.grounded, f.hp])
	get_tree().quit()


## 입력 없이 서 있을 때 밀리는지, 걷는 속도와 멈추는 거리가 맞는지 확인
func _drift() -> void:
	game.sfx.muted = true
	for map in Arena.MAPS.size():
		var line := "맵%d " % map
		for wi in Weapons.DATA.size():
			game.weapon = [wi, wi]
			game._setup_round(map)
			game.brains = [null, null]
			game.state = Game.S.ROLL
			game.roll_full = true
			var x0 := game.fighters[0].pos[Fighter.HIP].x
			var x1 := game.fighters[1].pos[Fighter.HIP].x
			for i in 380:
				game.step()
			for i in 600:
				game.step()
			line += "%s %d/%d%s  " % [Weapons.DATA[wi]["id"], roundi(game.fighters[0].pos[Fighter.HIP].x - x0), roundi(game.fighters[1].pos[Fighter.HIP].x - x1), "" if game.fighters[0].alive and game.fighters[1].alive else " 죽음"]
		print(line)
	game.weapon = [0, 0]
	game._setup_round(0)
	game.state = Game.S.FIGHT
	var f := game.fighters[0]
	for i in 60:
		game.step()
	for dir: int in [1, -1]:
		f.ix = dir
		for i in 60:
			game.step()
		var v := f.vel(Fighter.HIP).x
		var x := f.pos[Fighter.HIP].x
		f.ix = 0
		for i in 60:
			game.step()
		print("방향 %d: 속도 %d, 멈출 때까지 %d" % [dir, v, f.pos[Fighter.HIP].x - x])
	print("매 라운드 뽑기: ", game.every_round)
	var same := 0
	var was: Array = game.weapon.duplicate()
	game.round_no = 0
	for r in 200:
		game.next_round()
		same += int(game.weapon[0] == was[0]) + int(game.weapon[1] == was[1]) + int(not game.roll_full)
		was = game.weapon.duplicate()
	print("200라운드 중 무기가 안 바뀐 횟수: ", same)
	game.state = Game.S.FIGHT
	game.brains = [null, null]
	f = game.fighters[0]
	for i in 60:
		game.step()
	var y := f.pos[Fighter.HIP].y
	var top := y
	f.up = true
	for i in 100:
		game.step()
		top = minf(top, f.pos[Fighter.HIP].y)
	print("점프 높이 %d" % (y - top))
	get_tree().quit()

## 그래픽별 프레임 시간 재기: godot --path . -- --bench=1 (높음) / --bench=2 (낮음)
func _bench(q: int) -> void:
	game.sfx.muted = true
	if q == 9:  # 메뉴 화면만 찍기
		game.gfx = 0
		game.auto_low = true
		game.apply_gfx()
		game.hud.refresh()
		for i in 15:
			await get_tree().process_frame
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("/tmp/bench_9.png")
		get_tree().quit()
		return
	game.gfx = q
	game.apply_gfx()
	game.state = Game.S.FIGHT
	game.weapon = [3, 7]
	game._setup_round(1)
	game.brains = [Ai.new(game.fighters[0], 2), Ai.new(game.fighters[1], 2)]
	game.hud.refresh()
	for i in 10:
		await get_tree().process_frame
	var t0 := Time.get_ticks_usec()
	var n := 40
	for i in n:
		if game.state != Game.S.FIGHT:
			game.state = Game.S.FIGHT
			game._setup_round(1)
			game.brains = [Ai.new(game.fighters[0], 2), Ai.new(game.fighters[1], 2)]
		await get_tree().process_frame
	print("BENCH q=%d %.2fms/frame  size=%s" % [q, (Time.get_ticks_usec() - t0) / 1000.0 / n, get_viewport().get_visible_rect().size])
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("/tmp/bench_%d.png" % q)
	get_tree().quit()
