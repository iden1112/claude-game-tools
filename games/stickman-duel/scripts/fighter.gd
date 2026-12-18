class_name Fighter
extends RefCounted
## 관절 12개를 베를레 적분으로 움직이는 스틱맨.
## 살아 있을 때는 "근육"이 자세를 잡고, 맞거나 쓰러지면 근육이 풀려 래그돌이 됩니다.

const H := 1.0 / 120.0
const SPEED := 270.0      # 걷는 속도(픽셀/초)
const JUMP := 800.0
const WALL_PUSH := 380.0  # 벽을 박찰 때 옆으로 튀는 속도
const WALL_SLIDE := 130.0 # 벽에 기대어 미끄러지는 속도
const STAND := 48.0
const DAMAGE := 0.75     # 전체 피해량. 낮추면 경기가 길어짐
const KNOCKBACK := 0.66  # 전체 밀려나는 힘. 낮추면 낙사가 줄고 경기가 길어짐

enum {HEAD, NECK, HIP, KL, FL, KR, FR, EL, HL, ER, HR, TIP}
const BONES: Array = [
	[HEAD, NECK, 20.0], [NECK, HIP, 40.0],
	[HIP, KL, 26.0], [KL, FL, 26.0], [HIP, KR, 26.0], [KR, FR, 26.0],
	[NECK, EL, 22.0], [EL, HL, 22.0], [NECK, ER, 22.0], [ER, HR, 22.0],
]
const INV := [0.8, 0.5, 0.4, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.7]
const RAD := [13.0, 8.0, 12.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 5.0, 4.0]

var game: Game
var idx := 0
var foe: Fighter
var color := Color.RED
var pos := PackedVector2Array()
var prev := PackedVector2Array()
var old := PackedVector2Array()
var scarf := PackedVector2Array()

# 입력
var ix := 0
var up := false
var dn := false
var atk := false
var sp := false
var _up_was := false

var w: Dictionary
var hp := 100.0
var hp_lag := 100.0
var alive := true
var face := 1.0
var aim := 0.0
var muscle := 1.0
var stun := 0.0
var slow := 0.0
var frozen := 0.0
var flash := 0.0
var cd := 0.0
var sp_cd := 0.0
var sw := -1.0
var power := 1.0
var hit_cd := 0.0
var clash_cd := 0.0
var lava_cd := 0.0
var whirl := 0.0
var whirl_a := 0.0
var dash := 0.0
var dash_v := Vector2.ZERO
var dash_dmg := 0.0
var slam := false
var armed := true
var recoil := 0.0
var grounded := false
var plat: Arena.Plat = null
var air_t := 0.0
var jump_lock := 0.0
var jumps := 2
var wall := 0          # 닿아 있는 벽의 방향(-1 왼쪽, 1 오른쪽, 0 없음)
var wall_t := 0.0      # 벽에서 떨어진 직후에도 잠깐 벽 점프를 받아 줌
var wall_side := 0
var wall_lock := 0.0   # 벽을 박찬 직후 좌우 입력을 잠깐 무시
var leaning := false
var burn := 0.0
# 무기별 특수 상태
var counter := 0.0   # 카타나 반격 자세
var bonk := 0.0      # 프라이팬: 다음 한 방이 기절
var confused := 0.0  # 좌우 조작 반대
var dagger := 0.0    # 수리검: 왼손 단검 휘두르는 중
var dagger_hit := false
var glide := 0.0     # 우산 활공
var disarm := 0.0    # 무기 압수
var timestop := 0.0  # 시간 정지
var invuln := 0.0    # 무적
var burrow := 0.0    # 땅속
var charmed := 0.0   # 매혹: 상대에게 걸어감
var rooted := 0.0    # 거미줄에 묶임
var rage := 0.0      # 쌍절곤 광폭화
var gravflip := 0.0  # 중력 반전
var sleep := 0.0     # 잠듦 (맞으면 깸)
var grind := 0.0     # 전기톱 폭주 돌진
var phase := 0.0
var time := 0.0
var trail: Array[Vector2] = []
var _moved := Vector2.ZERO  # 근육이 옮긴 운동량(질량 x 거리)


func setup(g: Game, i: int, at: Vector2, weapon: int, col: Color) -> void:
	game = g
	idx = i
	color = col
	w = Weapons.DATA[weapon]
	face = 1.0 if i == 0 else -1.0
	aim = 0.0 if i == 0 else PI
	var o := [Vector2(0, -60), Vector2(0, -40), Vector2.ZERO, Vector2(-6, 24), Vector2(-10, 46), Vector2(6, 24), Vector2(10, 46),
		Vector2(-12, -24), Vector2(-16, -6), Vector2(12 * face, -28), Vector2(30 * face, -34), Vector2((30.0 + w["len"]) * face, -34)]
	for p: Vector2 in o:
		pos.append(at + p)
	prev = pos.duplicate()
	old = pos.duplicate()
	for k in 7:
		scarf.append(pos[NECK])


func vel(i: int) -> Vector2:
	return (pos[i] - old[i]) / H


func _mass() -> float:
	var m := 0.0
	for q: float in INV:
		m += 1.0 / q
	return m


func push(v: Vector2) -> void:
	for i in 12:
		prev[i] -= v * H


func set_vx(v: float) -> void:
	for i in 12:
		prev[i].x = pos[i].x - v * H


func set_vy(v: float) -> void:
	for i in 12:
		prev[i].y = pos[i].y - v * H


func teleport(d: Vector2) -> void:
	for i in 12:
		pos[i] += d
		prev[i] += d
		old[i] += d


func deflects() -> bool:
	return alive and (whirl > 0.0 or (invuln > 0.0 and w["id"] == "shield"))


func swinging() -> bool:
	return whirl > 0.0 or (sw > 0.28) or (dash > 0.0 and w["kind"] == "melee")


func muzzle() -> Vector2:
	return pos[HR] + Vector2.from_angle(aim) * float(w["len"])


func can_act() -> bool:
	return alive and stun <= 0.0 and frozen <= 0.0 and timestop <= 0.0 and burrow <= 0.0 and sleep <= 0.0


func _pull(i: int, t: Vector2, k: float) -> void:
	var d := (t - pos[i]) * k * muscle
	pos[i] += d
	prev[i] += d * 0.75
	_moved += d / float(INV[i])


func step() -> void:
	time += H
	var ar := game.arena
	for n in ["stun", "slow", "frozen", "flash", "cd", "sp_cd", "hit_cd", "clash_cd", "lava_cd", "jump_lock", "whirl", "wall_t", "wall_lock", "burn", "counter", "bonk", "confused", "dagger", "glide", "disarm", "timestop", "invuln", "burrow", "charmed", "rooted", "rage", "gravflip", "sleep", "grind"]:
		var v: float = get(n)
		if v > 0.0:
			set(n, maxf(0.0, v - H))
	if burn > 0.0 and alive:
		drain(6.0 * H)
		if randf() < 0.16:
			game.fx.flame(pos[randi() % 7], Vector2(randf_range(-30, 30), randf_range(-150, -60)), randf_range(6, 11))
	hp_lag = move_toward(hp_lag, hp, 40.0 * H)
	# 시간 정지: 몸이 그대로 멈춤. 그동안 받은 힘은 풀릴 때 한꺼번에 적용
	if timestop > 0.0 and alive:
		old = pos.duplicate()
		return
	recoil = move_toward(recoil, 0.0, 5.0 * H)
	var want := 0.0 if not alive else (0.05 if stun > 0.0 or frozen > 0.0 or sleep > 0.0 else 1.0)
	muscle = want if want < muscle else move_toward(muscle, want, 4.5 * H)
	old = pos.duplicate()

	# 관성 + 중력
	var grav := 1900.0 * ar.grav * H * H
	if dash > 0.0:
		grav = 0.0
	elif gravflip > 0.0 and ar.top_below(pos[HIP].x, pos[HIP].y) < 9000.0:
		# 중력 지팡이: 땅에 짓눌림 (발밑이 낭떠러지면 걸지 않음)
		grav *= 2.5
	var damp := 0.985 if frozen > 0.0 else 0.9988
	for i in 12:
		var v := ((pos[i] - prev[i]) * damp).limit_length(15.0)
		prev[i] = pos[i]
		pos[i] += v
		pos[i].y += grav

	_find_ground(ar)
	_find_wall(ar)
	if alive:
		_control(ar)
		_pose()
	elif sw >= 0.0:
		sw = -1.0
	# 근육 힘만으로 몸 전체가 밀리거나 떠오르지 않도록 되돌림
	if alive:
		var back := _moved / _mass()
		if grounded:
			back.y = 0.0
		for i in 12:
			pos[i] -= back
			prev[i] -= back * 0.75

	for k in 7:
		_solve()
		_collide(ar)
	_scarf_step()

	if swinging() and w["kind"] != "ranged":
		trail.push_front(pos[TIP])
		if trail.size() > 16:
			trail.resize(16)
	elif not trail.is_empty():
		trail.pop_back()


func _find_ground(ar: Arena) -> void:
	grounded = false
	plat = null
	if not alive or muscle < 0.3 or jump_lock > 0.0 or dash > 0.0:
		return
	var hip := pos[HIP]
	var vy := (pos[HIP].y - prev[HIP].y) / H
	if vy < -120.0:
		return
	for p in ar.plats:
		if hip.x < p.rect.position.x - 6 or hip.x > p.rect.end.x + 6:
			continue
		var top: float = p.rect.position.y
		if p.one_way and (dn or hip.y > top - 16):
			continue
		if hip.y < top - 4 and hip.y > top - STAND - 8 - maxf(0.0, vy * H):
			grounded = true
			plat = p
			return


## 공중에서 단단한 발판의 옆면에 몸이 닿았는지
func _find_wall(ar: Arena) -> void:
	wall = 0
	leaning = false
	if grounded or not can_act() or dash > 0.0:
		return
	var hip := pos[HIP]
	for p in ar.plats:
		if p.one_way or hip.y < p.rect.position.y - 14 or hip.y > p.rect.end.y + 6:
			continue
		if absf(hip.x - (p.rect.position.x - RAD[HIP])) < 9.0:
			wall = 1
		elif absf(hip.x - (p.rect.end.x + RAD[HIP])) < 9.0:
			wall = -1
	if wall != 0:
		wall_side = wall
		wall_t = 0.1
		leaning = ix == wall and wall_lock <= 0.0 and confused <= 0.0


func _control(ar: Arena) -> void:
	var hip := pos[HIP]
	var can := can_act()
	if foe and foe.alive:
		var d := foe.pos[NECK] - pos[NECK]
		if absf(d.x) > 12.0:
			face = signf(d.x)
		var a := d.angle()
		if w["id"] == "bow":
			a -= face * absf(d.x) * 0.00022
		if w["id"] in ["bomb", "poison"]:
			a -= face * clampf(absf(d.x) * 0.0016, 0.25, 0.8)
		if w["id"] == "snowball":
			a -= face * clampf(absf(d.x) * 0.0009, 0.1, 0.5)
		if dash <= 0.0:
			aim = rotate_toward(aim, a, 6.5 * H)
	# 좌우 이동
	var mx := -ix if confused > 0.0 else ix
	if rooted > 0.0:
		mx = 0
	if charmed > 0.0 and foe:
		mx = int(signf(foe.pos[HIP].x - pos[HIP].x))
		if absf(foe.pos[HIP].x - pos[HIP].x) < 50.0 or (grounded and ar.top_below(pos[HIP].x + mx * 55.0, pos[HIP].y) > 9000.0):
			mx = 0
	var target := (mx if wall_lock <= 0.0 else -wall_side) * SPEED * (0.5 if slow > 0.0 else 1.0)
	var acc := 0.09 if grounded else 0.035
	if grounded and ar.slippery:
		acc = 0.022
	if not can:
		acc *= 0.1
		target = 0.0
	if dash > 0.0:
		dash -= H
		for i in 12:
			prev[i] = pos[i] - dash_v * H
		if dash <= 0.0:
			dash_dmg = 0.0
			for i in 12:
				prev[i] = pos[i] - dash_v * 0.3 * H
	else:
		# 몸 전체의 평균 속도를 목표 속도로 맞춤
		var v := 0.0
		for i in 12:
			v += (pos[i].x - prev[i].x) / float(INV[i])
		v /= _mass() * H
		# 크게 밀려나는 중에는 입력이 속도를 바로 지우지 않게 함
		var a2 := acc * (0.35 if absf(v) > SPEED * 1.5 else 1.0)
		var dv := (target - v) * a2
		for i in 12:
			prev[i].x -= dv * H
	# 땅 딛기
	if grounded:
		jumps = 2
		air_t = 0.0
		glide = 0.0
		var top: float = plat.rect.position.y
		var h := STAND * (0.62 if dn or gravflip > 0.0 else 1.0)
		var dy := (top - h - pos[HIP].y) * 0.22 * muscle
		pos[HIP].y += dy
		prev[HIP].y = lerpf(prev[HIP].y + dy, pos[HIP].y, 0.45)
		# 움직이는 발판과 컨베이어 벨트가 몸을 실어 나름
		var carry := plat.vel + Vector2(plat.belt, 0)
		if carry != Vector2.ZERO:
			for i in 12:
				pos[i] += carry * H
				prev[i] += carry * H
		# 점프 버섯: 밟으면 높이 튀어 오름
		if not dn and jump_lock <= 0.0 and ar.pad_at(pos[HIP].x, top):
			jump_lock = 0.2
			jumps = 1
			set_vy(-Arena.PAD_JUMP)
			grounded = false
			game.sfx.play("jump", -2.0)
			game.fx.puff(pos[HIP] + Vector2(0, 44), 8, ar.dust)
	else:
		air_t += H
		if air_t > 0.1 and jumps == 2:
			jumps = 1
		if dn and can:
			for i in 12:
				pos[i].y += 900.0 * H * H
		elif glide > 0.0 and (pos[HIP].y - prev[HIP].y) / H > 110.0:
			for i in 12:
				prev[i].y = lerpf(prev[i].y, pos[i].y - 110.0 * H, 0.5)
		elif leaning and (pos[HIP].y - prev[HIP].y) / H > WALL_SLIDE:
			for i in 12:
				prev[i].y = lerpf(prev[i].y, pos[i].y - WALL_SLIDE * H, 0.6)
			if randf() < 0.08:
				game.fx.puff(pos[HIP] + Vector2(wall * 12, 30), 1, ar.dust)
	# 벽 점프: 횟수를 쓰지 않고, 뒤이어 공중 점프도 한 번 할 수 있음
	# 벽 쪽을 누른 채면 살짝만 튀어 같은 벽을 타고 오르고, 아니면 멀리 튐
	var jump_in := up and not _up_was and rooted <= 0.0
	if jump_in and can and not grounded and wall_t > 0.0 and dash <= 0.0:
		var climb := mx == wall_side
		var out := WALL_PUSH * (0.55 if climb else 1.0)
		for i in 12:
			prev[i].x = pos[i].x + wall_side * out * H
		set_vy(-JUMP * 0.95)
		jumps = 1
		jump_lock = 0.14
		wall_lock = 0.05 if climb else 0.13
		wall_t = 0.0
		leaning = false
		game.sfx.play("jump", -5.0)
		game.fx.puff(pos[HIP] + Vector2(wall_side * 14, 24), 9, ar.dust)
	# 점프 (공중에서 한 번 더)
	elif jump_in and can and jumps > 0 and dash <= 0.0:
		jumps -= 1
		jump_lock = 0.14
		set_vy(-JUMP * (1.0 if grounded else 0.9))
		game.sfx.play("jump", -8.0)
		game.fx.puff(pos[HIP] + Vector2(0, 42), 6, game.arena.dust)
		grounded = false
	_up_was = up
	# 내려찍기 필살기
	if slam and (grounded or not can):
		slam = false
		if can:
			game.combat.shockwave(self, Vector2(hip.x, plat.rect.position.y))
	# 공격
	if can and game.state != Game.S.ROLL and disarm <= 0.0 and charmed <= 0.0 and counter <= 0.0:
		if sp and sp_cd <= 0.0 and armed:
			sp_cd = w["sp_cd"]
			game.combat.special(self)
		elif atk and cd <= 0.0 and armed and whirl <= 0.0:
			cd = w["cd"] * (0.5 if rage > 0.0 else 1.0)
			game.combat.attack(self)
	if not can:
		whirl = 0.0


func start_swing(p := 1.0) -> void:
	sw = 0.0
	power = p
	hit_cd = 0.0


func _pose() -> void:
	_moved = Vector2.ZERO
	var hip := pos[HIP]
	var vx := (pos[HIP].x - prev[HIP].x) / H
	var lean := clampf(vx * 0.03, -13, 13)
	_pull(NECK, hip + Vector2(lean, -40), 0.22)
	_pull(HEAD, pos[NECK] + Vector2(lean * 0.4 + face * 3, -20), 0.22)
	# 다리
	if grounded:
		phase += absf(vx) * H / 27.0
		var top: float = plat.rect.position.y
		var run := clampf(absf(vx) / 160.0, 0.0, 1.0)
		for s in 2:
			var a := phase + PI * s
			var x := lerpf(-13.0 if s == 0 else 13.0, sin(a) * 28.0 * signf(vx), run)
			var y := maxf(0.0, cos(a)) * 19.0 * run
			_pull(FL if s == 0 else FR, Vector2(hip.x + x, top - 4 - y), 0.4)
	elif leaning:
		_pull(FL, hip + Vector2(wall * 9, 40), 0.25)
		_pull(FR, hip + Vector2(wall * 10, 20), 0.25)
	else:
		_pull(FL, hip + Vector2(-face * 14 - vx * 0.025, 38), 0.12)
		_pull(FR, hip + Vector2(face * 14 - vx * 0.025, 28), 0.12)
	_pull(KL, (hip + pos[FL]) * 0.5 + Vector2(face * 9, -2), 0.2)
	_pull(KR, (hip + pos[FR]) * 0.5 + Vector2(face * 9, -2), 0.2)
	# 무기 팔
	var sh := pos[NECK] + Vector2(0, 4)
	var kind: String = w["kind"]
	var ln: float = w["len"]
	var off := 0.0
	var reach := 34.0
	var k := 0.25
	if kind == "melee":
		off = -1.0
	elif kind == "ranged":
		off = -recoil
		reach = 34.0 - recoil * 14.0
	else:
		reach = 22.0
	if sw >= 0.0:
		sw += H / float(w["dur"])
		k = 0.5
		var u := clampf((sw - 0.28) / 0.62, 0.0, 1.0)
		if kind == "thrust":
			reach = lerpf(22.0, 8.0, clampf(sw / 0.28, 0, 1)) if sw < 0.28 else lerpf(8.0, 44.0, sin(minf(u * 1.6, 1.0) * PI * 0.5))
		elif kind != "ranged":
			off = lerpf(-1.0, -2.3, clampf(sw / 0.28, 0, 1)) if sw < 0.28 else lerpf(-2.3, 1.25, u * u * (3.0 - 2.0 * u))
		if sw >= 1.0:
			sw = -1.0
			power = 1.0
	var ang := aim + face * off
	if whirl > 0.0:
		whirl_a += 19.0 * H * face
		ang = whirl_a
		k = 0.5
	_pull(HR, sh + Vector2.from_angle(aim + face * off * 0.6 if whirl <= 0.0 else ang) * reach, k)
	_pull(ER, (sh + pos[HR]) * 0.5 + Vector2(-face * 5, 9), 0.15)
	if kind != "flail":
		_pull(TIP, pos[HR] + Vector2.from_angle(ang) * ln, k)
	elif sw >= 0.0 or whirl > 0.0:
		_pull(TIP, pos[HR] + Vector2.from_angle(ang) * ln, 0.42)
	# 반대쪽 팔
	if dagger > 0.0:
		# 수리검 필살기: 왼손 단검을 크게 휘두름
		_pull(HL, sh + Vector2.from_angle(dagger_ang()) * 36.0, 0.5)
	elif leaning:
		_pull(HL, pos[NECK] + Vector2(wall * 14, -14), 0.35)
	elif w["id"] in ["hammer", "bat", "spear", "shotgun", "rocket", "bow", "scythe", "flame", "minigun", "katana", "guitar", "fish", "sniper", "trident", "drill", "rod", "chainsaw", "water", "firework", "pickaxe"]:
		var grip := pos[HR] + (pos[TIP] - pos[HR]).normalized() * (16.0 if w["id"] != "bow" else -12.0)
		_pull(HL, grip, 0.35)
	else:
		_pull(HL, pos[NECK] + Vector2(-face * (20.0 + lean * 0.3), 26 + sin(phase) * 8 - (14.0 if not grounded else 0.0)), 0.15)
	_pull(EL, (pos[NECK] + pos[HL]) * 0.5 + Vector2(-face * 6, 7), 0.12)


func _solve() -> void:
	for b: Array in BONES:
		_link(b[0], b[1], b[2], false)
	_link(HR, TIP, w["len"], w["kind"] == "flail")


func _link(a: int, b: int, ln: float, rope: bool) -> void:
	var d := pos[b] - pos[a]
	var l := d.length()
	if l < 0.001 or (rope and l < ln):
		return
	var wa: float = INV[a]
	var wb: float = INV[b]
	var c := d * ((l - ln) / l / (wa + wb))
	pos[a] += c * wa
	pos[b] -= c * wb


func _collide(ar: Arena) -> void:
	var limp := muscle < 0.5
	for p in ar.plats:
		var r: Rect2 = p.rect
		for i in 12:
			if not limp and i != HEAD and i != NECK and i != HIP:
				continue
			var q := pos[i]
			var rad: float = RAD[i]
			if q.x < r.position.x - rad or q.x > r.end.x + rad or q.y < r.position.y - rad or q.y > r.end.y + rad:
				continue
			if p.one_way:
				if limp and old[i].y <= r.position.y - rad + 4.0:
					pos[i].y = r.position.y - rad
					prev[i].x = lerpf(prev[i].x, pos[i].x, 0.06)
				continue
			var up_d := q.y - (r.position.y - rad)
			var dn_d := (r.end.y + rad) - q.y
			var lf := q.x - (r.position.x - rad)
			var rt := (r.end.x + rad) - q.x
			var m := minf(minf(up_d, dn_d), minf(lf, rt))
			if m == up_d:
				pos[i].y = r.position.y - rad
				prev[i].x = lerpf(prev[i].x, pos[i].x, 0.01 if ar.slippery else 0.06)
			elif m == dn_d:
				pos[i].y = r.end.y + rad
			elif m == lf:
				pos[i].x = r.position.x - rad
			else:
				pos[i].x = r.end.x + rad


func _scarf_step() -> void:
	scarf[0] = pos[NECK] + Vector2(-face * 3, -4)
	var wind := Vector2(-face * 1.1 + sin(time * 5.0 + idx) * 0.4, 0.7 + sin(time * 9.0) * 0.5)
	for k in range(1, scarf.size()):
		scarf[k] += wind
		var d := scarf[k] - scarf[k - 1]
		scarf[k] = scarf[k - 1] + d.limit_length(8.5)


## 점 p에서 몸까지의 거리(x)와 머리 여부(y)
func near(p: Vector2) -> Vector2:
	var hd := p.distance_to(pos[HEAD]) - 14.0
	var best := hd
	var head := 1.0
	for i in range(1, BONES.size()):
		var b: Array = BONES[i]
		var d := p.distance_to(Geometry2D.get_closest_point_to_segment(p, pos[b[0]], pos[b[1]])) - 6.0
		if d < best:
			best = d
			head = 0.0
	return Vector2(best, head)


func hurt(dmg: float, kb: Vector2, at: Vector2, head := false) -> void:
	if not alive or game.state == Game.S.ROLL or burrow > 0.0:
		return
	if invuln > 0.0:
		game.fx.sparks(at, Vector2.ZERO, 8, Color(2.2, 2.0, 1.0))
		game.sfx.play("clang", -8.0)
		return
	if counter > 0.0:
		counter = 0.0
		game.combat.counter_strike(self)
		return
	if sleep > 0.0:
		sleep = 0.0
		dmg *= 1.5
		game.fx.word(pos[HEAD] + Vector2(0, -50), "깨움!", Color("8fffd0"), 26)
	# 방패: 앞에서 오는 공격은 크게 줄임
	if w["id"] == "shield" and armed and disarm <= 0.0 and can_act() and kb.x * face < -1.0:
		dmg *= 0.35
		kb *= 0.6
		game.fx.sparks(at, Vector2(face, 0), 8, Color(1.4, 1.8, 2.4))
		game.sfx.play("clang", -6.0)
	if head:
		dmg *= 1.4
	dmg = maxf(1.0, dmg * DAMAGE)
	kb *= KNOCKBACK
	hp -= dmg
	flash = 0.12 if dmg >= 3.0 else 0.03
	var k := 1.0 + (1.0 - maxf(hp, 0.0) / 100.0) * 0.5
	push(kb * k)
	var near_i := HEAD if head else NECK
	prev[near_i] -= kb * 0.5 * H
	if kb.length() > 120.0:
		stun = maxf(stun, clampf(0.08 + kb.length() * k / 2600.0, 0.1, 0.6))
		sw = -1.0
		dash = 0.0
		jump_lock = 0.1
	game.on_hit(self, dmg, kb, at, head)
	if hp <= 0.0:
		die()


## 밀려나거나 경직되지 않고 체력만 깎임(불, 독)
func drain(v: float) -> void:
	if not alive or not foe.alive or game.state == Game.S.ROLL:
		return
	hp -= v
	if hp <= 0.0:
		die()


func heal(v: float) -> void:
	if alive:
		hp = minf(100.0, hp + v)
		game.fx.word(pos[HEAD] + Vector2(0, -30), "+%d" % roundi(v), Color("8dff9a"), 22)


func die() -> void:
	if not alive:
		return
	hp = 0.0
	alive = false
	whirl = 0.0
	dash = 0.0
	game.on_death(self)


# ---------------------------------------------------------------- 그리기

func draw(c: CanvasItem) -> void:
	var ink := Weapons.INK
	var body := color
	if burrow > 0.0:
		return
	if timestop > 0.0:
		body = color.lerp(Color("9a9aa8"), 0.65)
	elif flash > 0.0:
		body = Color(2.2, 2.2, 2.2)
	elif slow > 0.0 or frozen > 0.0:
		body = color.lerp(Color("8fe9ff"), 0.22)
	elif burn > 0.0:
		body = color.lerp(Color(1.8, 0.8, 0.2), 0.3)
	_draw_trail(c)
	# 목도리
	var sc := color.lightened(0.45)
	for k in range(scarf.size() - 1, 0, -1):
		c.draw_line(scarf[k], scarf[k - 1], ink, 9.5 - k * 0.5)
	for k in range(scarf.size() - 1, 0, -1):
		c.draw_line(scarf[k], scarf[k - 1], sc, 6.0 - k * 0.5)
		c.draw_circle(scarf[k], (6.0 - k * 0.5) * 0.5, sc)
	# 뒤쪽 팔다리 → 몸통 → 앞쪽 팔다리
	var back := body.darkened(0.28)
	_limb(c, [NECK, EL, HL], back, 8.0)
	if w["id"] == "shuriken" and disarm <= 0.0:
		var dd := dagger_dir()
		if dagger > 0.0:
			var a0 := aim - face * 2.2
			var a1 := dagger_ang()
			c.draw_arc(pos[NECK] + Vector2(0, 4), 74, minf(a0, a1), maxf(a0, a1), 16, Color(1.6, 1.8, 2.2, 0.45), 10)
		c.draw_set_transform_matrix(Transform2D(dd, Vector2(-dd.y, dd.x) * face, pos[HL]))
		Weapons.dagger(c)
		c.draw_set_transform_matrix(Transform2D.IDENTITY)
	if w["id"] == "glove":
		var g := (pos[HL] - pos[EL]).normalized()
		c.draw_set_transform_matrix(Transform2D(g, Vector2(-g.y, g.x) * face, pos[HL]))
		Weapons.glove(c, Vector2(8, 0))
		c.draw_set_transform_matrix(Transform2D.IDENTITY)
	_limb(c, [HIP, KL, FL], back, 9.0)
	_limb(c, [HIP, KR, FR], body, 9.0)
	_limb(c, [NECK, HIP], body, 12.0)
	_limb(c, [HEAD, NECK], body, 8.0)
	if w["id"] == "flail":
		_draw_flail(c)
	if armed and disarm <= 0.0:
		var d := (pos[TIP] - pos[HR]).normalized() if w["kind"] != "flail" else Vector2.from_angle(aim - face * 0.6)
		c.draw_set_transform_matrix(Transform2D(d, Vector2(-d.y, d.x) * face, pos[HR]))
		Weapons.paint(c, w["id"], time)
		c.draw_set_transform_matrix(Transform2D.IDENTITY)
	_limb(c, [NECK, ER, HR], body, 8.0)
	c.draw_circle(pos[HR], 7.0, ink)
	c.draw_circle(pos[HR], 4.8, sc)
	_draw_head(c, body, sc)
	_draw_status(c)
	if frozen > 0.0:
		var mid := (pos[NECK] + pos[HIP]) * 0.5
		var pts := PackedVector2Array()
		for q in [Vector2(-34, -62), Vector2(10, -76), Vector2(38, -46), Vector2(42, 34), Vector2(22, 62), Vector2(-28, 58), Vector2(-44, 12)]:
			pts.append(mid + q)
		c.draw_colored_polygon(pts, Color(0.6, 0.92, 1.0, 0.5))
		pts.append(pts[0])
		c.draw_polyline(pts, Color(1.2, 1.5, 1.6, 0.9), 3)
		c.draw_line(mid + Vector2(-22, -40), mid + Vector2(-30, 8), Color(1, 1, 1, 0.8), 5)


func _draw_status(c: CanvasItem) -> void:
	if not alive:
		return
	var mid := (pos[NECK] + pos[HIP]) * 0.5
	var top := pos[HEAD] + Vector2(0, -30)
	if counter > 0.0:
		var k := 0.6 + 0.4 * sin(time * 30.0)
		c.draw_arc(mid, 62, 0, TAU, 32, Color(2.2, 1.6, 1.9, 0.5 * k), 4)
	if invuln > 0.0 and w["id"] == "shield":
		c.draw_arc(mid, 80, 0, TAU, 40, Color(1.2, 1.6, 2.4, 0.55), 6)
		c.draw_circle(mid, 78, Color(0.5, 0.7, 1.2, 0.12))
	if bonk > 0.0 and fmod(time, 0.2) < 0.1:
		c.draw_circle(pos[TIP], 10, Color(2.4, 2.2, 1.2, 0.7))
	if confused > 0.0:
		for i in 3:
			var q := top + Vector2.from_angle(time * 5.0 + TAU * i / 3.0) * Vector2(22, 7)
			Weapons._pg(c, PackedVector2Array([q + Vector2(0, -7), q + Vector2(2, -2), q + Vector2(7, 0), q + Vector2(2, 2), q + Vector2(0, 7), q + Vector2(-2, 2), q + Vector2(-7, 0), q + Vector2(-2, -2)]), Color("ffe25a"), 1.5)
	if charmed > 0.0:
		for i in 3:
			var u := fmod(time * 1.2 + i / 3.0, 1.0)
			_heart(c, top + Vector2((i - 1) * 18 + sin(time * 6.0 + i) * 4, 10 - u * 40), 7.0 * (1.0 - u * 0.4), Color(2.0, 0.6, 1.0, 1.0 - u))
	if timestop > 0.0:
		c.draw_arc(mid, 70, -PI * 0.5, -PI * 0.5 + TAU * timestop / 1.6, 40, Color(2.0, 1.8, 1.2, 0.8), 5)
		Weapons.gear(c, top, time)
	if rage > 0.0:
		var k := 0.5 + 0.5 * sin(time * 25.0)
		c.draw_arc(mid, 66 + k * 6, 0, TAU, 32, Color(2.4, 0.5, 0.3, 0.35 + 0.25 * k), 6)
	if gravflip > 0.0:
		# 위에서 짓누르는 아래 화살표
		for i in 3:
			var q := mid + Vector2((i - 1) * 26, -90 + fmod(time * 160.0 + i * 20.0, 90.0))
			Weapons._pg(c, PackedVector2Array([q + Vector2(-8, -4), q + Vector2(0, 6), q + Vector2(8, -4)]), Color(1.6, 1.2, 2.6, 0.8), 0.0)
	if sleep > 0.0:
		for i in 3:
			var u := fmod(time * 0.8 + i / 3.0, 1.0)
			var q := pos[HEAD] + Vector2(16 + u * 24, -20 - u * 40)
			var z := 5.0 + u * 5.0
			c.draw_polyline(PackedVector2Array([q + Vector2(-z, -z), q + Vector2(z, -z), q + Vector2(-z, z), q + Vector2(z, z)]), Color(1.6, 2.0, 2.4, 1.0 - u), 2.5)
	if rooted > 0.0:
		Weapons.web(c, mid, 58, minf(1.0, rooted * 2.0))
	if disarm > 0.0:
		c.draw_arc(pos[HR], 14, 0, TAU, 16, Color(2.2, 0.6, 0.5, 0.7), 3)
		c.draw_line(pos[HR] + Vector2(-9, -9), pos[HR] + Vector2(9, 9), Color(2.2, 0.6, 0.5, 0.7), 3)
	if glide > 0.0 and not grounded:
		# 펼친 우산
		var h := pos[HR] + Vector2(0, -70)
		c.draw_line(pos[HR], h, Weapons.INK, 5)
		var cp := PackedVector2Array()
		for i in 13:
			cp.append(h + Vector2.from_angle(PI + PI * i / 12.0) * Vector2(62, 34))
		Weapons._pg(c, cp, Color("ff8cc6"), 3.0)
		for i in 4:
			c.draw_line(h, h + Vector2.from_angle(PI + PI * (i + 0.5) / 4.0) * Vector2(62, 34), Color("d9579b"), 2)


const DAGGER_T := 0.3


## 단검 휘두르는 각도 (위 뒤쪽에서 앞 아래로)
func dagger_ang() -> float:
	var u := clampf(1.0 - dagger / DAGGER_T, 0.0, 1.0)
	return aim + face * lerpf(-2.2, 1.3, u * u * (3.0 - 2.0 * u))


func dagger_dir() -> Vector2:
	if dagger > 0.0:
		return (pos[HL] - pos[NECK] - Vector2(0, 4)).normalized()
	return (pos[HL] - pos[EL]).normalized()


func dagger_tip() -> Vector2:
	return pos[HL] + dagger_dir() * 40.0


func _heart(c: CanvasItem, at: Vector2, r: float, col: Color) -> void:
	c.draw_circle(at + Vector2(-r * 0.5, 0), r * 0.6, col)
	c.draw_circle(at + Vector2(r * 0.5, 0), r * 0.6, col)
	c.draw_colored_polygon(PackedVector2Array([at + Vector2(-r * 1.08, r * 0.2), at + Vector2(r * 1.08, r * 0.2), at + Vector2(0, r * 1.3)]), col)


func _limb(c: CanvasItem, ids: Array, col: Color, wd: float) -> void:
	var p := PackedVector2Array()
	for i: int in ids:
		p.append(pos[i])
	var n := p.size()
	for i in n:
		c.draw_circle(p[i], wd * 0.5 + 2.6, Weapons.INK)
	for i in n - 1:
		c.draw_line(p[i], p[i + 1], Weapons.INK, wd + 5.2)
	for i in n - 1:
		c.draw_line(p[i], p[i + 1], col, wd)
	for i in n:
		c.draw_circle(p[i], wd * 0.5, col)
	var hl := Vector2(-wd * 0.2, -wd * 0.2)
	for i in n - 1:
		c.draw_line(p[i] + hl, p[i + 1] + hl, col.lightened(0.28), wd * 0.26)


func _draw_head(c: CanvasItem, body: Color, sc: Color) -> void:
	var h := pos[HEAD]
	var upv := (pos[HEAD] - pos[NECK]).normalized()
	var rt := Vector2(-upv.y, upv.x)
	c.draw_circle(h, 17.0, Weapons.INK)
	c.draw_circle(h, 14.2, body)
	c.draw_circle(h + Vector2(-4, -5), 5.5, body.lightened(0.28))
	# 머리띠
	var a := h + upv * 5.0
	c.draw_line(a - rt * 14.5, a + rt * 14.5, Weapons.INK, 8.5)
	c.draw_line(a - rt * 14.0, a + rt * 14.0, sc, 5.0)
	var knot := a - rt * face * 15.0
	var sway := sin(time * 8.0) * 3.0
	for s: float in [-1.0, 1.0]:
		var e := knot - rt * face * 13.0 + Vector2(0, 5 * s + sway)
		c.draw_line(knot, e, Weapons.INK, 6.0)
		c.draw_line(knot, e, sc, 3.2)
	# 눈
	for s: float in [0.0, 1.0]:
		var e := h + rt * face * (2.0 + s * 7.5) - upv * 2.5
		if alive:
			var shut := fposmod(time + idx * 1.3, 3.4) < 0.1 or stun > 0.0
			if shut:
				c.draw_line(e - rt * 2.6, e + rt * 2.6, Weapons.INK, 2.4)
			else:
				c.draw_circle(e, 3.5, Color.WHITE)
				c.draw_circle(e + Vector2.from_angle(aim) * 1.2, 1.9, Weapons.INK)
		else:
			c.draw_line(e + Vector2(-3, -3), e + Vector2(3, 3), Weapons.INK, 2.4)
			c.draw_line(e + Vector2(3, -3), e + Vector2(-3, 3), Weapons.INK, 2.4)


func _draw_flail(c: CanvasItem) -> void:
	var a := pos[HR] + Vector2.from_angle(aim - face * 0.6) * 18.0
	var b := pos[TIP]
	var sag := maxf(0.0, float(w["len"]) - a.distance_to(b)) * 0.45
	for i in 8:
		var u := (i + 0.5) / 8.0
		var q := a.lerp(b, u) + Vector2(0, sin(u * PI) * sag)
		c.draw_circle(q, 5.0, Weapons.INK)
		c.draw_circle(q, 3.0, Weapons.STEEL_D)
	for i in 8:
		var d := Vector2.from_angle(TAU * i / 8.0 + time * 2.0)
		var n := d.orthogonal() * 5.0
		c.draw_colored_polygon(PackedVector2Array([b + d * 12 + n, b + d * 24, b + d * 12 - n]), Weapons.INK)
	c.draw_circle(b, 16.0, Weapons.INK)
	c.draw_circle(b, 13.0, Color("7d73a0"))
	c.draw_circle(b + Vector2(-4, -4), 5.0, Color("b9b0dc"))


func _draw_trail(c: CanvasItem) -> void:
	if trail.size() < 3 or w["kind"] == "thrust":
		return
	var col: Color = w["col"]
	var sh := pos[NECK]
	var k := 1.8 if w["id"] == "saber" else 1.15
	for i in trail.size() - 1:
		var a := trail[i]
		var b := trail[i + 1]
		if a.distance_to(b) < 2.0:
			continue
		var f := 1.0 - float(i) / trail.size()
		var f2 := 1.0 - float(i + 1) / trail.size()
		var ia := a.lerp(sh, 0.5 * f + 0.05)
		var ib := b.lerp(sh, 0.5 * f2 + 0.05)
		var c1 := Color(col.r * k, col.g * k, col.b * k, 0.55 * f)
		var c2 := Color(col.r * k, col.g * k, col.b * k, 0.55 * f2)
		c.draw_primitive(PackedVector2Array([a, b, ib]), PackedColorArray([c1, c2, Color(c2, 0.0)]), PackedVector2Array())
		c.draw_primitive(PackedVector2Array([a, ib, ia]), PackedColorArray([c1, Color(c2, 0.0), Color(c1, 0.0)]), PackedVector2Array())
