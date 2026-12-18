class_name Combat
extends Node2D
## 무기별 공격과 필살기, 투사체, 폭발, 블랙홀, 광선

class Shot:
	var kind := ""
	var p := Vector2.ZERO
	var v := Vector2.ZERO
	var r := 5.0
	var who: Fighter
	var dmg := 10.0
	var kb := 300.0
	var life := 2.0
	var age := 0.0
	var g := 0.0
	var home := 0.0
	var hit_t := 0.0
	var stuck := false
	var rot := 0.0
	var boss := false  # 던진 본체(돌아오면 다시 무장)
	var tag := 0       # 마술 카드 필살기: 0 황금, 1 파랑, 2 빨강

class Hole:
	var p := Vector2.ZERO
	var t := 2.3
	var who: Fighter

class Cloud:
	var p := Vector2.ZERO
	var t := 2.4
	var who: Fighter

## 흡혈 지팡이: 두 사람을 잇는 끈
class Tether:
	var who: Fighter
	var t := 2.5
	var tick := 0.0

## 우산 필살기: 상대 머리 위를 따라다니며 비를 뿌리고, 끝에 벼락
class Storm:
	var who: Fighter
	var p := Vector2.ZERO
	var t := 3.0
	var tick := 0.0
	var struck := false

class Beam:
	var who: Fighter
	var t := 0.75
	var tick := 0.0
	var a := Vector2.ZERO
	var b := Vector2.ZERO

## 튕겨낼 수 없는 큰 필살기
const BIG := ["orbit", "tornado", "tsunami", "bigbomb", "avalanche", "meteor"]
const CARD_COLS: Array[Color] = [Color("ffd24a"), Color("5aa8ff"), Color("ff5a4a")]
## 튕겨내면 사라지는 것 (줄에 달린 것, 물줄기)
const SOFT := ["hook", "flame", "water", "yoyo", "lure", "bigline"]

var game: Game
var shots: Array[Shot] = []
var holes: Array[Hole] = []
var beams: Array[Beam] = []
var clouds: Array[Cloud] = []
var tethers: Array[Tether] = []
var storms: Array[Storm] = []
var later: Array = []
var time := 0.0


func clear() -> void:
	shots.clear()
	holes.clear()
	beams.clear()
	clouds.clear()
	tethers.clear()
	storms.clear()
	later.clear()


func after(t: float, f: Callable) -> void:
	later.append([t, f])


func shoot(f: Fighter, kind: String, ang: float, spd: float, dmg := -1.0) -> Shot:
	var s := Shot.new()
	s.kind = kind
	s.who = f
	s.p = f.muzzle()
	# 총구가 벽 속이면 몸 앞에서 발사
	if game.arena.solid_at(s.p):
		s.p = f.pos[Fighter.NECK]
	s.v = Vector2.from_angle(ang) * spd
	s.dmg = f.w["dmg"] if dmg < 0.0 else dmg
	s.kb = f.w["kb"]
	shots.append(s)
	return s


func attack(f: Fighter) -> void:
	var d := Vector2.from_angle(f.aim)
	var fx := game.fx
	var sfx := game.sfx
	match f.w["id"]:
		"sword", "hammer", "spear", "flail", "saber", "bat", "scythe", "glove", "katana", "pan", "guitar", "fish", "trident", "umbrella", "shield", "drill", "chicken", "nunchaku", "chainsaw", "pickaxe":
			f.start_swing()
			if f.grounded or f.w["kind"] == "thrust":
				f.push(Vector2(d.x * 130, 0))
			sfx.play("swing", -4.0 if f.w["id"] != "hammer" else 0.0)
		"bow":
			var s := shoot(f, "arrow", f.aim, 1200)
			s.g = 500
			s.life = 3.0
			f.recoil = 0.2
			sfx.play("bow")
		"shotgun":
			_pellets(f, 7, 0.15, 1.0)
			f.push(-d * 230)
		"rocket":
			var s := shoot(f, "rocket", f.aim, 720)
			s.r = 9
			f.recoil = 0.5
			f.push(-d * 190)
			fx.puff(f.pos[Fighter.HR] - d * 40, 8, Color("cfcfd8"))
			sfx.play("shot")
		"laser":
			var s := shoot(f, "bolt", f.aim, 1650)
			s.life = 1.0
			f.recoil = 0.15
			sfx.play("laser", -5.0)
		"bomb":
			_bomb(f, f.aim, 760)
			f.recoil = 0.5
			sfx.play("swing")
		"ice":
			var s := shoot(f, "shard", f.aim, 980)
			s.life = 1.2
			f.recoil = 0.2
			sfx.play("ice", -5.0)
		"zap":
			f.recoil = 0.2
			sfx.play("zap", -2.0)
			var m := f.muzzle()
			var e := f.foe
			if e.deflects() and m.distance_to(e.pos[Fighter.NECK]) < 350.0:
				fx.bolt(m, e.pos[Fighter.NECK], f.w["col"])
				fx.sparks(e.pos[Fighter.NECK], Vector2.ZERO, 12, Color(2.2, 2.0, 1.0))
				sfx.play("clang", -6.0)
			elif e.alive and e.burrow <= 0.0 and m.distance_to(e.pos[Fighter.NECK]) < 350.0:
				fx.bolt(m, e.pos[Fighter.NECK], f.w["col"])
				e.hurt(f.w["dmg"], (d + Vector2(0, -0.4)) * float(f.w["kb"]), e.pos[Fighter.NECK])
			else:
				fx.bolt(m, m + d.rotated(randf_range(-0.2, 0.2)) * 260, f.w["col"], 3.5)
		"hook":
			var s := shoot(f, "hook", f.aim, 1500)
			s.life = 0.32
			s.r = 9
			f.recoil = 0.35
			sfx.play("bow")
		"boom":
			var s := shoot(f, "boom", f.aim, 980)
			s.r = 13
			s.boss = true
			s.life = 3.0
			f.armed = false
			sfx.play("swing")
		"hole":
			var s := shoot(f, "orb", f.aim, 560)
			s.r = 12
			s.home = 1.8
			s.life = 2.0
			f.recoil = 0.2
			sfx.play("warp", -6.0)
		"flame":
			var s := shoot(f, "flame", f.aim + randf_range(-0.13, 0.13), randf_range(640, 780))
			s.life = 0.3
			s.r = 13
			f.recoil = 0.12
			if randf() < 0.45:
				sfx.play("fire", -9.0)
		"minigun":
			_bullet(f, 0.06)
			f.push(-d * 22)
		"poison":
			_flask(f, f.aim, 760)
			f.recoil = 0.5
			sfx.play("swing")
		"shuriken":
			_star(f, f.aim, 7.0)
			f.recoil = 0.35
			sfx.play("swing", -7.0)
		"sniper":
			_snipe(f, -1.0)
		"bubble":
			var s := shoot(f, "bubble", f.aim + randf_range(-0.12, 0.12), 480)
			s.r = 14
			s.home = 1.6
			s.life = 1.7
			f.recoil = 0.15
			sfx.play("jump", -9.0)
		"yoyo":
			var s := shoot(f, "yoyo", f.aim, 1050)
			s.r = 12
			s.life = 1.0
			sfx.play("swing", -6.0)
		"magnet":
			# 맞으면 끌려옴
			var s := shoot(f, "pull", f.aim, 760)
			s.r = 14
			s.life = 0.55
			f.recoil = 0.2
			sfx.play("zap", -10.0)
		"clock":
			var s := shoot(f, "gear", f.aim, 860)
			s.r = 10
			s.life = 1.0
			f.recoil = 0.2
			sfx.play("tick", -4.0)
		"fan":
			var s := shoot(f, "gust", f.aim, 950)
			s.r = 24
			s.life = 0.42
			f.recoil = 0.3
			sfx.play("swing", -2.0)
		"card":
			var s := shoot(f, "card", f.aim, 1350)
			s.r = 8
			s.life = 0.8
			f.recoil = 0.25
			sfx.play("swing", -8.0)
		"web":
			var s := shoot(f, "web", f.aim, 980)
			s.r = 9
			s.g = 200
			s.life = 0.9
			f.recoil = 0.2
			sfx.play("bow", -6.0)
		"megaphone":
			var s := shoot(f, "shout", f.aim, 820)
			s.r = 16
			s.life = 0.4
			f.recoil = 0.25
			sfx.play("zap", -6.0)
		"rod":
			var s := shoot(f, "lure", f.aim - f.face * 0.12, 1100)
			s.r = 9
			s.g = 700
			s.life = 0.8
			f.recoil = 0.3
			sfx.play("bow", -6.0)
		"gravity":
			var s := shoot(f, "gorb", f.aim, 760)
			s.r = 12
			s.life = 1.2
			f.recoil = 0.2
			sfx.play("warp", -8.0)
		"flute":
			var s := shoot(f, "note", f.aim, 820)
			s.r = 10
			s.life = 1.0
			s.rot = randf() * TAU
			f.recoil = 0.1
			sfx.play("pick", -10.0)
		"banana":
			_banana(f, f.aim - f.face * 0.3, 820, -1.0)
			f.recoil = 0.4
			sfx.play("swing", -4.0)
		"hat":
			var s := shoot(f, "dove", f.aim, 720)
			s.r = 11
			s.home = 1.3
			s.life = 1.5
			f.recoil = 0.2
			sfx.play("jump", -8.0)
		"vampire":
			var s := shoot(f, "batshot", f.aim, 880)
			s.r = 11
			s.life = 1.1
			f.recoil = 0.2
			sfx.play("warp", -9.0)
		"snowball":
			var s := shoot(f, "snow", f.aim, 900)
			s.g = 900
			s.r = 12
			s.life = 1.6
			f.recoil = 0.4
			sfx.play("swing", -5.0)
		"meteor":
			var s := shoot(f, "fireball", f.aim, 820)
			s.r = 12
			s.life = 1.1
			f.recoil = 0.3
			sfx.play("fire", -2.0)
		"water":
			# 화염방사기처럼 물줄기. 피해는 작지만 계속 밀어냄
			var s := shoot(f, "water", f.aim + randf_range(-0.06, 0.06), randf_range(760, 840))
			s.g = 500
			s.life = 0.36
			s.r = 10
			f.recoil = 0.1
			f.burn = 0.0
			if randf() < 0.3:
				sfx.play("fire", -14.0)
		"firework":
			var s := shoot(f, "rocketlet", f.aim, 900)
			s.r = 8
			s.life = 0.5
			f.recoil = 0.45
			sfx.play("shot", -6.0)


func special(f: Fighter) -> void:
	var d := Vector2.from_angle(f.aim)
	var e := f.foe
	var fx := game.fx
	var sfx := game.sfx
	fx.word(f.pos[Fighter.HEAD] + Vector2(0, -34), f.w["sp"], f.w["col"], 24)
	fx.ring(f.pos[Fighter.NECK], 70, Weapons.glow(f.w["col"], 1.5), 0.3)
	match f.w["id"]:
		"sword":
			f.dash = 0.22
			f.dash_v = d * 1250
			f.start_swing(1.5)
			f.sw = 0.2
			sfx.play("dash")
		"hammer":
			if f.grounded:
				f.jump_lock = 0.2
				f.set_vy(-640)
			f.sw = -1.0
			after(0.26, func() -> void:
				if f.can_act():
					f.slam = true
					f.start_swing(1.2)
					f.set_vy(1500))
			sfx.play("jump")
		"spear":
			var s := shoot(f, "spear", f.aim - f.face * 0.04, 1450, 24)
			s.g = 260
			s.boss = true
			s.kb = 820
			s.r = 8
			s.life = 1.3
			f.armed = false
			sfx.play("swing")
		"flail":
			f.whirl = 1.35
			f.whirl_a = f.aim
			sfx.play("dash")
		"saber":
			if e.alive:
				var to := e.pos[Fighter.HIP] + Vector2(signf(e.pos[0].x - f.pos[0].x) * 62, -8)
				if game.arena.top_below(to.x, to.y - 40) > 9000.0 or game.arena.solid_at(to):
					to.x = e.pos[Fighter.HIP].x - signf(e.pos[0].x - f.pos[0].x) * 62
				fx.puff(f.pos[Fighter.HIP], 12, Color("8dffc8"))
				f.teleport(to - f.pos[Fighter.HIP])
				f.face = signf(e.pos[0].x - f.pos[0].x)
				f.aim = (e.pos[Fighter.NECK] - f.pos[Fighter.NECK]).angle()
				f.trail.clear()
				fx.ring(to, 80, Color(0.6, 2.0, 1.2))
				f.start_swing(1.5)
			sfx.play("warp")
		"bat":
			f.start_swing(2.1)
			f.push(Vector2(d.x * 260, 0))
			sfx.play("dash")
		"bow":
			for i in 8:
				after(0.35 + i * 0.07, func() -> void:
					var s := shoot(f, "arrow", PI * 0.5, 1150, 8)
					s.p = Vector2(e.pos[Fighter.HIP].x + randf_range(-110, 110), e.pos[Fighter.HIP].y - 620)
					s.g = 500)
			sfx.play("bow")
		"shotgun":
			_pellets(f, 15, 0.22, 1.5)
			f.push(-d * 620)
			game.shake(9)
		"rocket":
			for i in 3:
				after(i * 0.16, func() -> void:
					if f.can_act():
						var s := shoot(f, "rocket", f.aim - f.face * 0.5 + (i - 1) * 0.35, 520, 13)
						s.home = 4.2
						s.life = 2.6
						s.r = 9
						s.kb = 410  # 일반 로켓(820)의 절반
						sfx.play("shot", -3.0))
		"laser":
			var b := Beam.new()
			b.who = f
			beams.append(b)
			sfx.play("warp")
		"bomb":
			# 하나뿐이지만 엄청 큰 폭탄
			var s := shoot(f, "bigbomb", f.aim, 700, 30)
			s.g = 1500
			s.r = 22
			s.kb = 1150
			s.life = 1.7
			sfx.play("swing")
		"ice":
			var c := f.pos[Fighter.NECK]
			fx.ring(c, 235, Color(0.9, 1.9, 2.4), 0.5)
			fx.flash(c, 190, Color(0.7, 1.4, 1.8))
			fx.chips(c, 22, Color("c8f6ff"))
			sfx.play("ice", 3.0)
			if e.alive and c.distance_to(e.pos[Fighter.NECK]) < 220:
				e.hurt(12, (e.pos[Fighter.NECK] - c).normalized() * 160, e.pos[Fighter.NECK])
				e.frozen = 1.25
		"zap":
			for i in 3:
				var x := e.pos[Fighter.HIP].x + (i - 1) * 85.0 + e.vel(Fighter.HIP).x * 0.2
				var y := minf(game.arena.top_below(x, e.pos[Fighter.HIP].y), e.pos[Fighter.HIP].y + 500)
				after(i * 0.16, func() -> void: fx.ring(Vector2(x, y), 46, Color(2.2, 2.0, 0.7), 0.45))
				after(0.45 + i * 0.16, func() -> void:
					fx.bolt(Vector2(x + 40, y - 800), Vector2(x, y), Color("fff06a"), 10, 0.3)
					fx.flash(Vector2(x, y), 60, Color(2.4, 2.2, 1.0))
					fx.sparks(Vector2(x, y), Vector2.UP, 14, Color(2.4, 2.1, 0.8), 600)
					sfx.play("zap")
					game.shake(6)
					if e.alive and absf(e.pos[Fighter.HIP].x - x) < 52 and e.pos[Fighter.HIP].y < y + 20:
						e.hurt(17, Vector2(0, -560), e.pos[Fighter.HEAD]))
		"hook":
			f.dash = 0.3
			f.dash_v = d * 1150
			f.dash_dmg = 18
			fx.puff(f.pos[Fighter.HIP], 12, Color("ffc08a"))
			sfx.play("dash")
		"boom":
			for i in 3:
				var s := shoot(f, "boom", f.aim + (i - 1) * 0.38, 900 + i * 60, 11)
				s.r = 13
				s.life = 3.0
			sfx.play("swing")
		"hole":
			var h := Hole.new()
			h.who = f
			h.p = f.pos[Fighter.NECK] + d * clampf(f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]), 130, 330)
			holes.append(h)
			sfx.play("hole", 3.0)
		"scythe":
			f.start_swing(1.2)
			var s := shoot(f, "reap", f.aim, 820, 20)
			s.p = f.pos[Fighter.NECK] + d * 40
			s.r = 26
			s.life = 0.9
			s.kb = 560
			sfx.play("warp", -3.0)
		"glove":
			f.start_swing()
			var s := shoot(f, "fist", f.aim, 1300, 25)
			s.r = 15
			s.life = 0.6
			s.kb = 1050
			s.boss = true
			f.armed = false
			f.push(-d * 200)
			sfx.play("shot")
		"flame":
			var dir := signf(d.x) if d.x != 0.0 else f.face
			var from := f.pos[Fighter.HIP]
			for i in 5:
				after(0.12 + i * 0.1, func() -> void: _pillar(f, from.x + dir * (70 + i * 65), from.y))
		"minigun":
			for i in 26:
				after(i * 0.04, func() -> void:
					if f.can_act():
						_bullet(f, 0.1)
						game.shake(3))
		"poison":
			for i in 4:
				_flask(f, f.aim + (i - 1.5) * 0.22, 640 + i * 90)
			sfx.play("swing")
		"katana":
			# 자세를 잡고 기다렸다가, 맞는 순간 피하고 반격
			f.counter = 0.9
			fx.flash(f.pos[Fighter.NECK], 40, Color(2.3, 2.0, 2.2))
			sfx.play("warp", -4.0)
		"pan":
			# 다음 한 방에 맞으면 기절
			f.bonk = 1.5
			f.start_swing(1.3)
			f.push(Vector2(d.x * 300, 0))
			sfx.play("dash")
		"guitar":
			# 주변 충격파 3번, 맞으면 좌우 조작이 반대로
			f.start_swing()
			for i in 3:
				after(i * 0.3, func() -> void:
					if not f.alive:
						return
					var c := f.pos[Fighter.NECK]
					fx.ring(c, 230, Color(2.2, 0.7, 1.8), 0.4)
					sfx.play("zap", -4.0)
					game.shake(4)
					if e.alive and e.burrow <= 0.0 and c.distance_to(e.pos[Fighter.NECK]) < 230:
						e.hurt(6, (e.pos[Fighter.NECK] - c).normalized() * 520 + Vector2(0, -260), e.pos[Fighter.NECK])
						if e.confused <= 0.0:
							fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "혼란!", Color("ff7ad9"), 26)
						e.confused = 1.3)
		"fish":
			f.start_swing()
			for i in 6:
				after(i * 0.08, func() -> void:
					if f.can_act():
						var s := shoot(f, "fish", f.aim + (i - 2.5) * 0.16, 720, 8)
						s.r = 11
						s.kb = 300
						s.home = 2.2
						s.life = 1.5
						sfx.play("jump", -6.0))
		"shuriken":
			# 왼손 단검으로 뛰어들며 크게 벰
			f.dagger = Fighter.DAGGER_T
			f.dagger_hit = true
			f.push(Vector2(d.x * 620, -120))
			fx.puff(f.pos[Fighter.HIP], 8, Color("d8dce8"))
			sfx.play("dash")
		"sniper":
			fx.ring(e.pos[Fighter.NECK], 60, Color(2.3, 0.5, 0.4), 0.45)
			sfx.play("tick")
			after(0.45, func() -> void:
				if f.can_act():
					_snipe(f, 34.0))
		"trident":
			# 땅을 쓸고 지나가는 거대한 파도
			f.start_swing(1.2)
			var dir := signf(d.x) if d.x != 0.0 else f.face
			var s := shoot(f, "tsunami", 0.0 if dir > 0.0 else PI, 560, 14)
			s.p = f.pos[Fighter.HIP] + Vector2(dir * 50, -10)
			s.r = 58
			s.kb = 900
			s.life = 1.8
			sfx.play("boom", -4.0)
		"umbrella":
			# 상대 머리 위에 먹구름: 따라다니며 비를 퍼붓고 마지막에 벼락
			f.start_swing(1.0)
			var o := Storm.new()
			o.who = f
			o.p = e.pos[Fighter.HEAD] + Vector2(0, -290)
			storms.append(o)
			fx.puff(o.p, 12, Color("5d6478"))
			fx.word(e.pos[Fighter.HEAD] + Vector2(0, -60), "폭우!", Color("8fd0ff"), 28)
			sfx.play("hole", -4.0)
		"yoyo":
			var s := shoot(f, "orbit", f.aim, 0, 7)
			s.r = 16
			s.life = 2.6
			s.kb = 380
			s.rot = f.aim
			sfx.play("warp", -6.0)
		"magnet":
			fx.ring(f.muzzle(), 520, Color(2.2, 0.6, 0.5), 0.4)
			sfx.play("zap")
			if e.alive and e.burrow <= 0.0 and f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) < 520:
				e.disarm = 2.5
				e.whirl = 0.0
				e.push((f.pos[Fighter.NECK] - e.pos[Fighter.NECK]).normalized() * 650 + Vector2(0, -200))
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "무기 압수!", Color("ff8a8a"), 26)
				fx.sparks(e.pos[Fighter.HR], Vector2.ZERO, 14, Color(2.2, 1.2, 1.0))
		"clock":
			sfx.play("hole")
			if e.alive and e.burrow <= 0.0 and f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) < 700:
				e.timestop = 1.6
				e.whirl = 0.0
				fx.ring(e.pos[Fighter.NECK], 150, Color(1.6, 1.6, 1.8), 0.5)
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "정지!", Color("fff3c4"), 30)
		"shield":
			# 철벽과 방패 던지기 중 하나가 랜덤으로 나감
			if randf() < 0.5:
				f.invuln = 2.0
				fx.word(f.pos[Fighter.HEAD] + Vector2(0, -64), "철벽!", Color("8fb4ff"), 28)
				fx.ring(f.pos[Fighter.NECK], 110, Color(1.2, 1.6, 2.4), 0.4)
				sfx.play("clang")
			else:
				var s := shoot(f, "sthrow", f.aim, 1000, 14)
				s.r = 22
				s.kb = 620
				s.boss = true
				s.life = 3.0
				f.armed = false
				fx.word(f.pos[Fighter.HEAD] + Vector2(0, -64), "방패 던지기!", Color("8fb4ff"), 28)
				sfx.play("swing")
		"drill":
			f.burrow = 0.95
			f.whirl = 0.0
			fx.chips(f.pos[Fighter.HIP] + Vector2(0, 44), 20, game.arena.dust)
			fx.puff(f.pos[Fighter.HIP] + Vector2(0, 40), 10, game.arena.dust)
			sfx.play("hole", -2.0)
			after(0.9, func() -> void: _pop_up(f))
		"fan":
			var dir := signf(d.x) if d.x != 0.0 else f.face
			var x := f.pos[Fighter.HIP].x + dir * 80.0
			var top := game.arena.top_below(x, f.pos[Fighter.HIP].y - 20)
			var s := shoot(f, "tornado", 0.0, 0.0, 3)
			s.p = Vector2(x, (top - 60.0) if top < 9000.0 else f.pos[Fighter.HIP].y)
			s.v = Vector2(dir * 460.0, 0)
			s.r = 44
			s.life = 2.2
			sfx.play("hole", -4.0)
		"card":
			# 카드 세 장 중 하나를 뽑아 상대에게 날림
			var tag := randi() % 3
			fx.word(f.pos[Fighter.HEAD] + Vector2(0, -64), ["황금 카드!", "파랑 카드!", "빨강 카드!"][tag], CARD_COLS[tag], 30)
			fx.flash(f.pos[Fighter.HEAD] + Vector2(0, -40), 40, Weapons.glow(CARD_COLS[tag], 1.6))
			sfx.play("pick")
			after(0.25, func() -> void:
				if not f.can_act():
					return
				var s := shoot(f, "spcard", f.aim, 900, [6.0, 12.0, 8.0][tag])
				s.tag = tag
				s.r = 15
				s.kb = [150.0, 700.0, 250.0][tag]
				s.home = 1.5
				s.life = 1.4
				sfx.play("swing"))
		"web":
			var s := shoot(f, "net", f.aim, 820, 6)
			s.r = 30
			s.home = 1.2
			s.life = 1.3
			sfx.play("bow")
		"megaphone":
			var c := f.muzzle()
			for k in 3:
				after(k * 0.07, func() -> void: fx.ring(c, 120.0 + k * 100.0, Color(2.4, 2.2, 0.6), 0.35))
			sfx.play("ko", -2.0)
			game.shake(8)
			if e.alive and e.burrow <= 0.0 and c.distance_to(e.pos[Fighter.NECK]) < 380 and (e.pos[Fighter.NECK] - c).normalized().dot(d) > 0.2:
				e.hurt(8, d * 950 + Vector2(0, -300), e.pos[Fighter.NECK])
				e.sp_cd = maxf(e.sp_cd, 4.0)
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -60), "필살기 봉인!", Color("fff06a"), 26)
		"chicken":
			fx.chips(f.pos[Fighter.HEAD], 14, Color("fffaf0"))
			fx.word(f.pos[Fighter.HEAD] + Vector2(0, -64), "꼬끼오!!", Color("ffd84a"), 30)
			sfx.play("pick", 2.0)
			# 매혹: 공격과 필살기를 못 쓰고 닭 주인에게 걸어옴
			if e.alive and e.burrow <= 0.0 and f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) < 420:
				e.charmed = 2.0
				e.whirl = 0.0
				e.dagger = 0.0
				e.counter = 0.0
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "매혹!", Color("ff8ad8"), 28)
		"rod":
			var s := shoot(f, "bigline", f.aim, 1500, 12)
			s.r = 14
			s.life = 0.45
			f.recoil = 0.6
			sfx.play("bow")
		"nunchaku":
			f.rage = 4.0
			fx.ring(f.pos[Fighter.NECK], 120, Color(2.4, 0.6, 0.3), 0.4)
			fx.sparks(f.pos[Fighter.NECK], Vector2.UP, 16, Color(2.4, 0.9, 0.4))
			sfx.play("ko", -6.0)
		"gravity":
			fx.ring(f.muzzle(), 420, Color(1.4, 1.0, 2.6), 0.4)
			sfx.play("hole")
			if e.alive and e.burrow <= 0.0 and f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) < 460:
				# 무거운 중력으로 땅에 박아 꼼짝 못 하게 하고, 끝날 때 쿵 하고 기절
				e.gravflip = 0.8
				e.rooted = 0.8
				e.whirl = 0.0
				e.dash = 0.0
				e.set_vy(900)
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "짓눌림!", Color("c9b0ff"), 28)
				after(0.8, func() -> void:
					if not e.alive or e.burrow > 0.0:
						return
					var q := e.pos[Fighter.HIP]
					var hp0 := e.hp
					e.hurt(8, Vector2.ZERO, q)
					if e.alive and e.hp < hp0:
						e.stun = maxf(e.stun, 1.5)
						fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "기절!", Color("c9b0ff"), 30)
					fx.ring(q + Vector2(0, 40), 120, Color(1.4, 1.0, 2.6), 0.35)
					fx.chips(q + Vector2(0, 44), 18, game.arena.dust)
					game.shake(10)
					sfx.play("heavy"))
		"flute":
			for k in 3:
				after(k * 0.12, func() -> void: fx.ring(f.muzzle(), 160.0 + k * 140.0, Color(1.0, 2.2, 1.6), 0.4))
			sfx.play("win", -8.0)
			if e.alive and e.burrow <= 0.0 and f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) < 460:
				e.sleep = 2.5
				e.whirl = 0.0
				e.dash = 0.0
				fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "쿨쿨...", Color("8fffd0"), 28)
		"banana":
			for k in 5:
				_banana(f, f.aim - f.face * (0.1 + k * 0.17), 600.0 + k * 110.0, 8.0)
			sfx.play("swing")
		"hat":
			fx.puff(f.muzzle(), 14, Color("f0e0ff"))
			for k in 2:
				var s := shoot(f, "bunny", -PI * 0.5 + f.face * (0.5 + k * 0.4), 520, 15)
				s.g = 1900
				s.r = 14
				s.kb = 620
				s.life = 4.5
			sfx.play("warp")
		"chainsaw":
			f.grind = 0.5
			f.dash = 0.5
			f.dash_v = d * 880
			f.start_swing(1.2)
			fx.puff(f.pos[Fighter.HIP], 10, Color("ffcf9a"))
			sfx.play("dash", 2.0)
		"vampire":
			var tt := Tether.new()
			tt.who = f
			tethers.append(tt)
			fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "흡혈!", Color("ff6a8a"), 26)
			sfx.play("hole", -2.0)
		"bubble":
			var s := shoot(f, "trap", f.aim, 430, 12)
			s.r = 38
			s.home = 1.5
			s.life = 2.2
			sfx.play("warp", -3.0)
		"snowball":
			# 땅을 따라 구르며 점점 커지는 눈덩이
			var dir := signf(d.x) if d.x != 0.0 else f.face
			var s := shoot(f, "avalanche", 0.0 if dir > 0.0 else PI, 520, 16)
			s.p = f.pos[Fighter.HIP] + Vector2(dir * 60, -10)
			s.r = 28
			s.kb = 850
			s.g = 1500
			s.life = 2.4
			fx.chips(s.p, 12, Color("f4fbff"))
			sfx.play("hole", -4.0)
		"meteor":
			# 상대가 있던 자리에 경고 표시, 잠시 뒤 거대한 운석
			var x := e.pos[Fighter.HIP].x + e.vel(Fighter.HIP).x * 0.35
			var top := game.arena.top_below(x, e.pos[Fighter.HIP].y - 30)
			var to := Vector2(x, top if top < 9000.0 else e.pos[Fighter.HIP].y + 40)
			for k in 7:
				after(k * 0.25, func() -> void: fx.ring(to, 150, Color(2.4, 0.8, 0.3), 0.3))
			fx.word(to + Vector2(0, -80), "위험!", Color("ff8a4a"), 26)
			sfx.play("hole", -2.0)
			after(1.0, func() -> void:
				if not f.alive:
					return
				var s := Shot.new()
				s.kind = "meteor"
				s.who = f
				s.p = to + Vector2(-300, -1000)
				s.v = (to - s.p).normalized() * 1500.0
				s.r = 26
				s.dmg = 26
				s.kb = 950
				# 통과 발판 위에서도 표시한 자리에서 정확히 터지도록
				s.life = (to - s.p).length() / 1500.0
				shots.append(s)
				sfx.play("fire", 3.0))
		"water":
			# 앞으로 물대포를 쏘고, 그 반동으로 뒤로 크게 날아감
			var s := shoot(f, "splash", f.aim, 1100, 10)
			s.r = 30
			s.kb = 900
			s.life = 0.45
			f.burn = 0.0
			f.jump_lock = 0.15
			f.push(-d * 950 + Vector2(0, -250))
			fx.puff(f.muzzle(), 12, Color("a8d8ff"))
			game.shake(8)
			sfx.play("boom", -6.0)
		"firework":
			for i in 5:
				after(i * 0.08, func() -> void:
					if f.can_act():
						var s := shoot(f, "rocketlet", -PI * 0.5 + (i - 2) * 0.28, 950, 5)
						s.r = 8
						s.life = 0.6
						s.boss = false
						s.rot = 1.0  # 터질 때 파편이 상대를 쫓아감
						sfx.play("shot", -6.0))
		"pickaxe":
			# 앞에 돌벽을 세움. 그 자리에 상대가 있으면 위로 튕겨 올림
			f.start_swing(1.2)
			var dir := signf(d.x) if d.x != 0.0 else f.face
			# 상대가 가까우면 상대 바로 뒤에 세워 도망갈 길을 막음
			var gap := absf(e.pos[Fighter.HIP].x - f.pos[Fighter.HIP].x)
			var x := f.pos[Fighter.HIP].x + dir * 95.0
			if e.alive and gap < 340.0 and signf(e.pos[Fighter.HIP].x - f.pos[Fighter.HIP].x) == dir:
				x = e.pos[Fighter.HIP].x + dir * 45.0
			var top := game.arena.top_below(x, f.pos[Fighter.HIP].y - 10)
			if top > 9000.0:
				top = f.pos[Fighter.HIP].y + Fighter.STAND
			var r := Rect2(x - 18, top - 150, 36, 150)
			game.arena.add_wall(r, 4.5)
			fx.chips(Vector2(x, top), 18, game.arena.dust)
			fx.puff(Vector2(x, top), 10, game.arena.dust)
			game.shake(8)
			sfx.play("boom", -4.0)
			var q := e.pos[Fighter.HIP]
			if e.alive and e.burrow <= 0.0 and r.grow(24).has_point(q):
				e.hurt(16, Vector2(signf(q.x - x) * 300, -950), q)


## 카타나 반격: 맞는 순간 피해 없이 상대 뒤로 순간이동해 벰
func counter_strike(f: Fighter) -> void:
	var e := f.foe
	f.invuln = 0.35
	if not e.alive:
		return
	var side := signf(e.pos[Fighter.HIP].x - f.pos[Fighter.HIP].x)
	if side == 0.0:
		side = f.face
	var to := e.pos[Fighter.HIP] + Vector2(side * 66, -6)
	if game.arena.top_below(to.x, to.y - 40) > 9000.0 or game.arena.solid_at(to):
		to = e.pos[Fighter.HIP] + Vector2(-side * 66, -6)
	var from := f.pos[Fighter.NECK]
	f.teleport(to - f.pos[Fighter.HIP])
	f.face = signf(e.pos[Fighter.HIP].x - f.pos[Fighter.HIP].x)
	f.aim = (e.pos[Fighter.NECK] - f.pos[Fighter.NECK]).angle()
	f.trail.clear()
	game.fx.bolt(from, f.pos[Fighter.NECK], Color("ffd0dc"), 4, 0.25)
	game.fx.flash(e.pos[Fighter.NECK], 60, Color(2.6, 2.4, 2.6))
	game.fx.word(f.pos[Fighter.HEAD] + Vector2(0, -40), "반격!", Color("ffd0dc"), 30)
	game.sfx.play("clang", 2.0)
	game.shake(10)
	game.stop = 0.12
	f.start_swing(1.5)
	e.hurt(24, Vector2(f.face * 650, -380), e.pos[Fighter.NECK])


## 드릴: 땅속에서 상대 발밑으로 튀어나옴
func _pop_up(f: Fighter) -> void:
	f.burrow = 0.0
	if not f.alive:
		return
	var e := f.foe
	var x := e.pos[Fighter.HIP].x
	var top := game.arena.top_below(x, e.pos[Fighter.HIP].y - 10)
	var to := Vector2(x, top - Fighter.STAND) if top < 9000.0 else e.pos[Fighter.HIP] + Vector2(0, 40)
	f.teleport(to - f.pos[Fighter.HIP])
	f.trail.clear()
	f.jump_lock = 0.15
	f.set_vy(-700)
	game.fx.chips(to + Vector2(0, 46), 22, game.arena.dust)
	game.fx.puff(to + Vector2(0, 40), 12, game.arena.dust)
	game.sfx.play("boom", -4.0)
	game.shake(9)
	var q := e.pos[Fighter.HIP]
	if e.alive and absf(q.x - x) < 60 and q.y > to.y - 220:
		e.hurt(20, Vector2(0, -1000), q)


func _star(f: Fighter, ang: float, dmg: float) -> void:
	var s := shoot(f, "star", ang, 1150, dmg)
	s.r = 9
	s.g = 120
	s.life = 1.0


func _snipe(f: Fighter, dmg: float) -> void:
	var d := Vector2.from_angle(f.aim)
	var s := shoot(f, "snipe", f.aim, 2400, dmg)
	s.r = 5
	s.life = 0.8
	if dmg > 0.0:
		s.kb = 900
	f.recoil = 0.9
	f.push(-d * 240)
	game.fx.flash(f.muzzle(), 30, Color(2.6, 1.9, 0.8), 0.08)
	game.fx.puff(f.muzzle(), 5, Color("cfcfd8"))
	game.sfx.play("shot", 3.0)
	game.shake(7)


func _bullet(f: Fighter, spread: float) -> void:
	var s := shoot(f, "pellet", f.aim + randf_range(-spread, spread), 1350)
	s.life = 0.45
	s.r = 3.5
	f.recoil = 0.15
	game.fx.flash(f.muzzle(), 13, Color(2.6, 1.8, 0.7), 0.05)
	game.sfx.play("gun", -8.0)


func _flask(f: Fighter, ang: float, spd: float) -> void:
	var s := shoot(f, "flask", ang, spd)
	s.g = 1500
	s.r = 12
	s.life = 2.5


func _spill(s: Shot) -> void:
	var o := Cloud.new()
	o.p = s.p + Vector2(0, -22)
	o.who = s.who
	clouds.append(o)
	game.fx.chips(s.p, 8, Color("d9f2e4"))
	game.fx.puff(s.p, 8, Color("9be84a"))
	game.sfx.play("glass")


func _pillar(f: Fighter, x: float, y0: float) -> void:
	var y := game.arena.top_below(x, y0)
	if y > 9000.0:
		return
	var e := f.foe
	for i in 9:
		game.fx.flame(Vector2(x + randf_range(-16, 16), y - 6), Vector2(randf_range(-30, 30), randf_range(-520, -160)), randf_range(14, 24))
	game.fx.flash(Vector2(x, y - 30), 48, Color(2.6, 1.3, 0.4))
	game.sfx.play("fire", 2.0)
	game.shake(4)
	var q := e.pos[Fighter.HIP]
	if e.alive and absf(q.x - x) < 48 and q.y < y + 10 and q.y > y - 190:
		e.burn = 1.6
		e.hurt(11, Vector2(0, -560), q)


func _pellets(f: Fighter, n: int, spread: float, k: float) -> void:
	for i in n:
		var s := shoot(f, "pellet", f.aim + randf_range(-spread, spread), randf_range(1250, 1500))
		s.life = 0.3 * k
		s.r = 3.5
	f.recoil = 0.8
	game.fx.flash(f.muzzle(), 26, Color(2.6, 1.8, 0.7), 0.08)
	game.fx.sparks(f.muzzle(), Vector2.from_angle(f.aim), 8, Color(2.4, 1.5, 0.5))
	game.sfx.play("shot", 2.0)


func _banana(f: Fighter, ang: float, spd: float, dmg: float) -> void:
	var s := shoot(f, "banana", ang, spd, dmg)
	s.g = 1300
	s.r = 12
	s.life = 2.5


## 바닥의 바나나 껍질: 상대가 밟으면 미끄러짐
func _peel(s: Shot, e: Fighter) -> bool:
	if not e.alive or e.burrow > 0.0:
		return false
	if minf(s.p.distance_to(e.pos[Fighter.FL]), s.p.distance_to(e.pos[Fighter.FR])) > 26.0:
		return false
	var side := signf(e.vel(Fighter.HIP).x)
	if side == 0.0:
		side = e.face
	e.hurt(6, Vector2(side * 260, -560), s.p)
	e.stun = maxf(e.stun, 0.9)
	game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "미끌!", Color("ffe14a"), 26)
	game.sfx.play("jump", -2.0)
	return true


func _bomb(f: Fighter, ang: float, spd: float, dmg := -1.0) -> void:
	var s := shoot(f, "bomb", ang, spd, dmg)
	s.g = 1500
	s.r = 12
	s.life = 1.35


func shockwave(f: Fighter, p: Vector2) -> void:
	game.fx.ring(p, 260, Color(2.0, 1.3, 0.6), 0.45)
	game.fx.chips(p, 26, game.arena.dust)
	game.fx.puff(p + Vector2(-70, 0), 10, game.arena.dust)
	game.fx.puff(p + Vector2(70, 0), 10, game.arena.dust)
	game.sfx.play("boom")
	game.shake(16)
	var e := f.foe
	var q := e.pos[Fighter.HIP]
	if e.alive and absf(q.x - p.x) < 250 and absf(q.y - p.y) < 130:
		e.hurt(24, Vector2(signf(q.x - p.x) * 420, -760), q)


func _blast(s: Shot) -> void:
	var r: float = {"bomb": 115.0, "rocket": 95.0, "bigbomb": 215.0, "meteor": 150.0}[s.kind]
	explode(s.p, s.who, s.dmg, s.kb, r)
	if s.kind == "meteor":
		game.shake(20)
		game.fx.chips(s.p, 20, Color("7a4a3a"))
		for i in 8:
			game.fx.flame(s.p + Vector2(randf_range(-60, 60), -10), Vector2(randf_range(-80, 80), randf_range(-420, -120)), randf_range(14, 26))
	if s.kind == "bigbomb":
		game.shake(22)
		game.fx.ring(s.p, r, Color(2.6, 1.6, 0.5), 0.45)


## 폭죽: 터지면서 사방으로 불꽃 파편. 필살기(rot > 0) 파편은 상대를 쫓아감
func _burst(s: Shot) -> void:
	var homing := s.rot > 0.0
	var n := 10 if homing else 8
	var cols := [Color(2.6, 0.8, 1.9), Color(2.4, 2.1, 0.6), Color(0.7, 1.9, 2.6), Color(1.0, 2.5, 1.0)]
	var col: Color = cols[randi() % cols.size()]
	for i in n:
		var o := Shot.new()
		o.kind = "spark"
		o.who = s.who
		o.p = s.p
		o.v = Vector2.from_angle(TAU * i / n + randf_range(-0.2, 0.2)) * (420.0 if homing else 600.0)
		o.r = 6
		o.dmg = 3.0
		o.kb = 140
		o.life = 0.9 if homing else 0.3
		o.home = 3.2 if homing else 0.0
		o.hit_t = 0.12
		o.rot = col.h
		shots.append(o)
	game.fx.flash(s.p, 50, col, 0.12)
	game.fx.sparks(s.p, Vector2.ZERO, 16, col, 500)
	game.fx.ring(s.p, 70, col, 0.3)
	game.sfx.play("zap", -6.0)
	game.shake(3)


## 눈사태가 부서질 때
func _shatter(s: Shot) -> void:
	game.fx.chips(s.p, 24, Color("f4fbff"))
	game.fx.puff(s.p, 12, Color("e8f6ff"))
	game.sfx.play("glass", -4.0)


func explode(p: Vector2, who: Fighter, dmg: float, kb: float, r: float) -> void:
	game.fx.boom(p, r, Color("ffb04a"))
	game.sfx.play("boom")
	game.shake(13)
	for f in game.fighters:
		var q := f.pos[Fighter.NECK].lerp(f.pos[Fighter.HIP], 0.5)
		var dist := maxf(0.0, f.near(p).x)
		if dist < r:
			var k := 1.0 - dist / r * 0.6
			var dir := ((q - p).normalized() + Vector2(0, -0.5)).normalized()
			f.hurt(dmg * k * (1.0 if f != who else 0.4), dir * kb * k, q)


func step(h: float) -> void:
	time += h
	for i in range(later.size() - 1, -1, -1):
		later[i][0] -= h
		if later[i][0] <= 0.0:
			var f: Callable = later[i][1]
			later.remove_at(i)
			f.call()
	for i in range(shots.size() - 1, -1, -1):
		if _step_shot(shots[i], h):
			shots.remove_at(i)
	for i in range(holes.size() - 1, -1, -1):
		var o := holes[i]
		if o.who.timestop > 0.0:
			continue
		o.t -= h
		var e := o.who.foe
		var d := o.p - e.pos[Fighter.NECK]
		if e.alive and d.length() < 360:
			var k := 1.0 - d.length() / 400.0
			e.push(d.normalized() * (3600.0 * k + 900.0) * h + Vector2(0, -900.0 * k * h))
			if d.length() < 80 and e.hit_cd <= 0.0:
				e.hit_cd = 0.22
				e.hurt(4.0, Vector2.ZERO, e.pos[Fighter.NECK])
		if o.t <= 0.0:
			game.fx.ring(o.p, 130, Color(1.6, 0.9, 2.6))
			if e.alive and d.length() < 130:
				e.hurt(9, -d.normalized() * 620 + Vector2(0, -200), e.pos[Fighter.NECK])
			holes.remove_at(i)
	for i in range(clouds.size() - 1, -1, -1):
		var o := clouds[i]
		if o.who.timestop > 0.0:
			continue
		o.t -= h
		var e := o.who.foe
		if minf(o.p.distance_to(e.pos[Fighter.NECK]), o.p.distance_to(e.pos[Fighter.HIP])) < 88:
			e.slow = maxf(e.slow, 0.15)
			e.drain(11.0 * h)
		if o.t <= 0.0:
			clouds.remove_at(i)
	for i in range(storms.size() - 1, -1, -1):
		var o := storms[i]
		if o.who.timestop > 0.0:
			continue
		o.t -= h
		o.tick -= h
		var f := o.who
		var e := f.foe
		var want := e.pos[Fighter.HEAD] + Vector2(0, -290)
		o.p.x = move_toward(o.p.x, want.x, 470.0 * h)
		o.p.y = lerpf(o.p.y, want.y, minf(1.0, 3.0 * h))
		if o.t > 0.45 and o.tick <= 0.0:
			o.tick = 0.04
			var r := Shot.new()
			r.kind = "rain"
			r.who = f
			r.p = o.p + Vector2(randf_range(-58, 58), 26)
			r.v = Vector2(randf_range(-40, 40), 1250)
			r.r = 5
			r.dmg = 0.7
			r.kb = 0
			r.life = 0.9
			shots.append(r)
		if not o.struck and o.t <= 0.35:
			o.struck = true
			var top := game.arena.top_below(o.p.x, o.p.y + 30.0)
			var hit := e.alive and e.burrow <= 0.0 and absf(e.pos[Fighter.NECK].x - o.p.x) < 95.0 and e.pos[Fighter.NECK].y > o.p.y
			var end := Vector2(o.p.x, minf(top, o.p.y + 1100.0))
			if hit:
				end = e.pos[Fighter.NECK]
			game.fx.bolt(o.p + Vector2(0, 20), end, Color(2.0, 2.2, 2.8), 9.0, 0.35)
			game.fx.flash(end, 90, Color(2.4, 2.4, 2.8), 0.15)
			game.shake(10)
			game.sfx.play("zap")
			if hit:
				e.hurt(13.0, Vector2(signf(e.pos[Fighter.NECK].x - o.p.x) * 200.0, -420), end)
				e.stun = maxf(e.stun, 0.7)
				game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -50), "벼락!", Color("fff27a"), 30)
		if o.t <= 0.0 or not f.alive:
			storms.remove_at(i)
	for i in range(tethers.size() - 1, -1, -1):
		var o := tethers[i]
		if o.who.timestop > 0.0:
			continue
		o.t -= h
		o.tick -= h
		var f := o.who
		var e := f.foe
		if o.t <= 0.0 or not f.alive or not e.alive or e.burrow > 0.0 or f.pos[Fighter.NECK].distance_to(e.pos[Fighter.NECK]) > 600.0:
			tethers.remove_at(i)
			continue
		if o.tick <= 0.0:
			o.tick = 0.25
			e.drain(2.2)
			f.hp = minf(100.0, f.hp + 2.2)
			e.slow = maxf(e.slow, 0.3)
			game.fx.sparks(e.pos[Fighter.NECK], (f.pos[Fighter.NECK] - e.pos[Fighter.NECK]).normalized(), 4, Color(2.4, 0.4, 0.6), 300)
	for i in range(beams.size() - 1, -1, -1):
		var b := beams[i]
		b.t -= h
		b.tick -= h
		var f := b.who
		if b.t <= 0.0 or not f.can_act():
			beams.remove_at(i)
			continue
		var d := (f.pos[Fighter.TIP] - f.pos[Fighter.HR]).normalized()
		b.a = f.pos[Fighter.TIP]
		b.b = b.a + d * 1300
		if b.t < 0.55 and b.tick <= 0.0:
			b.tick = 0.09
			game.shake(3)
			game.sfx.play("laser", -9.0)
			var e := f.foe
			var n := Geometry2D.get_closest_point_to_segment(e.pos[Fighter.NECK], b.a, b.b)
			var n2 := Geometry2D.get_closest_point_to_segment(e.pos[Fighter.HIP], b.a, b.b)
			if e.alive and (e.near(n).x < 14 or e.near(n2).x < 14):
				if e.deflects():
					game.fx.sparks(n, -d, 8, Color(2.4, 1.0, 1.8))
				else:
					e.hurt(5.0, d * 110, n)


func _step_shot(s: Shot, h: float) -> bool:
	var f := s.who
	var e := f.foe
	# 회중시계: 시간이 멈춘 사람이 쏜 것은 그 자리에 멈춤 (풀리면 그대로 다시 날아감)
	if f.timestop > 0.0 and f.alive:
		return false
	s.age += h
	s.hit_t -= h
	if s.age > s.life:
		if s.kind in ["bomb", "rocket", "bigbomb", "meteor"]:
			_blast(s)
		elif s.kind == "flask":
			_spill(s)
		elif s.kind == "rocketlet":
			_burst(s)
		elif s.kind == "avalanche":
			_shatter(s)
		if s.boss:
			f.armed = true
		return true
	if s.stuck:
		if s.kind == "peel":
			return _peel(s, e)
		return false
	s.v.y += s.g * h
	if s.home > 0.0 and e.alive and s.age > 0.12:
		var want := (e.pos[Fighter.NECK] - s.p).angle()
		s.v = Vector2.from_angle(rotate_toward(s.v.angle(), want, s.home * h)) * s.v.length()
	if s.kind == "rocket":
		s.v *= 1.0 + 0.5 * h
		if randf() < 0.35:
			game.fx.puff(s.p - s.v.normalized() * 22, 1, Color("d8d4dc"))
	if s.kind == "shout":
		s.r = minf(s.r + 90.0 * h, 46.0)
	if s.kind == "orbit":
		if not f.alive:
			return true
		s.rot += 7.5 * h
		s.v = Vector2.ZERO
		s.p = f.pos[Fighter.NECK] + Vector2.from_angle(s.rot) * 95.0
	if s.kind == "yoyo" and s.age > 0.22:
		var home_v := f.muzzle() - s.p
		s.v = home_v.normalized() * 1300.0
		if home_v.length() < 34.0:
			return true
	if s.kind == "tornado" and randf() < 0.3:
		game.fx.puff(s.p + Vector2(randf_range(-30, 30), 50), 1, game.arena.dust)
	if s.kind in ["boom", "sthrow"]:
		s.rot += 24.0 * h
		if s.age > 0.28:
			var back := f.pos[Fighter.NECK] - s.p
			s.v = s.v.move_toward(back.normalized() * 1100, 3900 * h)
			if s.age > 0.5 and back.length() < 40:
				if s.boss:
					f.armed = true
				return true
	if s.kind == "rocketlet" and randf() < 0.5:
		game.fx.sparks(s.p - s.v.normalized() * 10, -s.v, 1, Color(2.4, 1.6, 0.6), 200)
	if s.kind == "meteor" and randf() < 0.6:
		game.fx.flame(s.p - s.v.normalized() * 20 + Vector2(randf_range(-10, 10), randf_range(-10, 10)), -s.v * 0.1, randf_range(14, 24))
	s.p += s.v * h

	# 눈사태: 땅을 따라 구르며 커짐. 벽에 부딪히면 부서짐
	if s.kind == "avalanche":
		s.r = minf(s.r + 16.0 * h, 62.0)
		s.rot += s.v.x / s.r * h
		var top := game.arena.top_below(s.p.x, s.p.y - s.r * 0.5)
		if s.v.y >= 0.0 and s.p.y + s.r >= top:
			s.p.y = top - s.r
			s.v.y = 0.0
		if game.arena.solid_at(s.p + Vector2(signf(s.v.x) * s.r, 0)):
			_shatter(s)
			return true

	# 바닥에 닿는 것: 바나나는 껍질이 되고, 토끼는 상대 쪽으로 깡충
	if s.kind in ["banana", "bunny"] and s.v.y > 0.0:
		var top := game.arena.top_below(s.p.x, s.p.y - s.r - 6.0)
		if s.p.y + s.r >= top and s.p.y - s.r < top + 10.0:
			s.p.y = top - s.r
			if s.kind == "banana":
				s.kind = "peel"
				s.stuck = true
				s.r = 16
				s.p.y = top - 5.0
				s.life = s.age + 6.0
				s.v = Vector2.ZERO
				game.sfx.play("hit", -12.0)
			else:
				var dir := signf(e.pos[Fighter.HIP].x - s.p.x)
				s.v = Vector2(dir * 380.0, -640.0)
				game.fx.puff(s.p + Vector2(0, s.r), 3, game.arena.dust)

	# 회오리 철퇴, 방패 철벽: 날아오는 것은 전부 튕겨냄 (큰 기술은 못 막음)
	if e.deflects() and s.kind not in BIG:
		var mid := (e.pos[Fighter.NECK] + e.pos[Fighter.HIP]) * 0.5
		var out := s.p - mid
		if out.length() < (float(e.w["len"]) + 28.0 if e.whirl > 0.0 else 80.0) + s.r:
			game.fx.sparks(s.p, out.normalized(), 10, Color(2.2, 2.0, 1.0))
			game.sfx.play("clang", -6.0)
			if s.kind in SOFT:
				return true
			var spd := maxf(s.v.length(), 700.0) * 1.1
			s.v = out.normalized() * spd
			s.home = 0.0
			if s.boss:
				s.hit_t = 9.0  # 던진 무기는 주인에게 그대로 돌아감
			else:
				s.who = e
				s.age = minf(s.age, s.life * 0.4)
			return false

	# 휘두르는 무기로 튕겨내기 (광선검은 들고만 있어도 튕김)
	if e.alive and e.armed and e.clash_cd <= 0.0 and e.w["kind"] != "ranged" and s.kind not in ["hook", "boom", "sthrow", "spear", "flame", "water", "splash", "fist", "yoyo", "lure", "bigline"] and s.kind not in BIG:
		var saber: bool = e.w["id"] in ["saber", "umbrella"] and e.can_act()
		if e.swinging() or saber:
			var q := Geometry2D.get_closest_point_to_segment(s.p, e.pos[Fighter.HR], e.pos[Fighter.TIP])
			if q.distance_to(s.p) < s.r + (12.0 if saber else 9.0):
				s.who = e
				s.v = (-s.v).rotated(randf_range(-0.15, 0.15)) * 1.1
				s.age = minf(s.age, s.life * 0.4)
				s.home = 0.0
				game.fx.sparks(s.p, Vector2.ZERO, 10, Color(2.2, 2.0, 1.0))
				game.sfx.play("clang", -6.0)
				return false

	# 명중
	if e.alive and s.hit_t <= 0.0 and e.burrow <= 0.0:
		var n := e.near(s.p)
		if n.x < s.r + 2.0:
			return _land(s, e, n.y > 0.5)

	# 지형
	var p := game.arena.solid_at(s.p)
	if p and s.kind not in ["boom", "sthrow", "orbit", "tornado", "tsunami", "avalanche"]:
		match s.kind:
			"meteor":
				_blast(s)
				return true
			"rocketlet":
				_burst(s)
				return true
			"snow":
				game.fx.chips(s.p, 8, Color("f4fbff"))
				game.sfx.play("hit", -12.0)
				return true
			"water":
				if randf() < 0.3:
					game.fx.sparks(s.p, Vector2(0, -1), 2, Color(0.8, 1.4, 2.2), 200)
				return true
			"bomb", "bigbomb":
				var r := p.rect
				if s.p.y - r.position.y < 24:
					s.p.y = r.position.y - 1
					s.v = Vector2(s.v.x * 0.6, -absf(s.v.y) * 0.45)
				else:
					s.v.x *= -0.5
					s.p.x = r.position.x - 1 if s.p.x < r.get_center().x else r.end.x + 1
			"rocket":
				explode(s.p, f, s.dmg, s.kb, 95)
				return true
			"hook":
				game.fx.sparks(s.p, -s.v.normalized(), 8, Color(2, 1.8, 1.2))
				f.push((s.p - f.pos[Fighter.NECK]).normalized() * 620 + Vector2(0, -220))
				return true
			"flask":
				_spill(s)
				return true
			"flame":
				return true
			"rain":
				game.fx.sparks(s.p, Vector2(0, -1), 2, Color(1.0, 1.6, 2.2), 160)
				return true
			"bunny":
				s.v.x = -s.v.x
				s.p.x += signf(s.v.x) * 8.0
				return false
			"fist":
				game.fx.sparks(s.p, -s.v.normalized(), 14, Color(2.4, 1.6, 0.8))
				game.sfx.play("heavy", -4.0)
				after(0.2, func() -> void: f.armed = true)
				return true
			"arrow", "spear":
				s.stuck = true
				s.life = minf(s.life, s.age + 0.9)
				game.fx.chips(s.p, 4, game.arena.dust)
				game.sfx.play("hit", -14.0)
			_:
				game.fx.sparks(s.p, -s.v.normalized(), 6, Weapons.glow(f.w["col"], 1.4), 300)
				return true
	if s.p.x < -700 or s.p.x > 2300 or s.p.y > 1400:
		if s.boss:
			f.armed = true
		return true
	return false


func _land(s: Shot, e: Fighter, head: bool) -> bool:
	var f := s.who
	var d := s.v.normalized()
	var kb := (d + Vector2(0, -0.3)) * s.kb
	match s.kind:
		"rocket", "bomb", "bigbomb", "meteor":
			_blast(s)
			return true
		"rocketlet":
			e.hurt(s.dmg, kb, s.p, head)
			_burst(s)
			return true
		"spcard":
			var hp0 := e.hp
			e.hurt(s.dmg, kb, s.p, head)
			game.fx.flash(s.p, 50, Weapons.glow(CARD_COLS[s.tag], 1.8), 0.14)
			game.fx.sparks(s.p, d, 14, Weapons.glow(CARD_COLS[s.tag], 1.8), 500)
			if e.alive and e.hp < hp0:
				match s.tag:
					0:
						e.stun = maxf(e.stun, 1.8)
						game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "기절!", CARD_COLS[0], 30)
					1:
						game.shake(8)
					2:
						e.burn = maxf(e.burn, 1.5)
						game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "화상!", CARD_COLS[2], 28)
			return true
		"snow":
			e.slow = maxf(e.slow, 1.1)
			game.fx.chips(s.p, 10, Color("f4fbff"))
		"fireball":
			e.burn = maxf(e.burn, 0.8)
			game.fx.puff(s.p, 6, Color("ff9a4a"))
		"water":
			# 물줄기: 아주 조금 깎고 계속 밀어냄. 불도 끔
			e.burn = 0.0
			e.push(d * s.kb)
			e.drain(s.dmg)
			return true
		"splash":
			e.burn = 0.0
			game.fx.sparks(s.p, d, 14, Color(0.8, 1.4, 2.2), 500)
		"avalanche":
			s.hit_t = 9.0
			e.hurt(s.dmg, Vector2(signf(s.v.x) * s.kb, -520), s.p)
			e.slow = maxf(e.slow, 1.5)
			return false
		"yoyo":
			# 맞히고 바로 손으로 돌아옴
			e.hurt(s.dmg, kb, s.p, head)
			s.hit_t = 9.0
			s.age = maxf(s.age, 0.22)
			return false
		"orbit":
			s.hit_t = 0.4
			e.hurt(s.dmg, (e.pos[Fighter.NECK] - f.pos[Fighter.NECK]).normalized() * s.kb + Vector2(0, -150), s.p, head)
			return false
		"lure":
			e.hurt(s.dmg, kb, s.p, head)
			e.push((f.pos[Fighter.NECK] - e.pos[Fighter.NECK]).normalized() * 350)
			return true
		"bigline":
			# 월척: 머리 위로 넘겨 뒤로 내던짐
			e.hurt(s.dmg, Vector2.ZERO, s.p)
			if e.alive:
				var side := signf(f.pos[Fighter.HIP].x - e.pos[Fighter.HIP].x)
				if side == 0.0:
					side = -f.face
				var dx := f.pos[Fighter.HIP].x + side * 130.0 - e.pos[Fighter.HIP].x
				e.stun = maxf(e.stun, 0.8)
				e.jump_lock = 0.2
				e.set_vy(-950)
				e.set_vx(clampf(dx, -1500.0, 1500.0))
				game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "월척!", Color("8fd0ff"), 30)
				game.sfx.play("dash")
			return true
		"gorb":
			e.hurt(s.dmg, Vector2(d.x * 150, -520), s.p, head)
			return true
		"bunny":
			explode(s.p, f, s.dmg, s.kb, 70)
			return true
		"batshot":
			f.hp = minf(100.0, f.hp + s.dmg * 0.4)
		"pull":
			e.hurt(s.dmg, (f.pos[Fighter.NECK] - e.pos[Fighter.NECK]).normalized() * s.kb + Vector2(0, -160), s.p)
			game.fx.ring(s.p, 30, Color(2.2, 0.6, 0.5), 0.2)
			return true
		"gear":
			e.slow = maxf(e.slow, 1.0)
		"web":
			e.slow = maxf(e.slow, 1.2)
		"net":
			e.rooted = 2.2
			e.hurt(s.dmg, Vector2.ZERO, s.p)
			game.fx.word(e.pos[Fighter.HEAD] + Vector2(0, -40), "꼼짝 마!", Color.WHITE, 26)
			game.sfx.play("glass", -4.0)
			return true
		"tornado":
			s.hit_t = 0.3
			e.hurt(s.dmg, Vector2(s.v.x * 0.4, -650), s.p)
			return false
		"tsunami":
			s.hit_t = 9.0
			e.hurt(s.dmg, Vector2(signf(s.v.x) * s.kb, -480), s.p)
			return false
		"hook":
			game.fx.sparks(s.p, d, 10, Color(2, 1.8, 1.2))
			e.hurt(s.dmg, (f.pos[Fighter.NECK] - s.p).normalized() * s.kb + Vector2(0, -230), s.p, head)
			return true
		"boom":
			s.hit_t = 0.35
			e.hurt(s.dmg, kb, s.p, head)
			return false
		"sthrow":
			# 가는 길, 돌아오는 길에 한 번씩
			s.hit_t = 0.45
			e.hurt(s.dmg, kb, s.p, head)
			e.stun = maxf(e.stun, 0.4)
			game.sfx.play("clang", -4.0)
			return false
		"flame":
			# 불은 조용히 깎고, 맞은 뒤에도 잠깐 탑니다
			e.burn = maxf(e.burn, 1.2)
			e.push(d * s.kb)
			e.drain(s.dmg)
			return true
		"flask":
			e.hurt(s.dmg, kb, s.p, head)
			_spill(s)
			return true
		"reap":
			f.heal(12)
		"shard":
			e.slow = 1.3
			game.fx.chips(s.p, 8, Color("c8f6ff"))
		"rain":
			# 빗방울은 조용히 깎고 발을 무겁게 함
			if e.invuln <= 0.0:
				e.drain(s.dmg)
				e.slow = maxf(e.slow, 0.4)
				e.push(Vector2(0, 160))
			game.fx.sparks(s.p, Vector2(0, -1), 2, Color(1.0, 1.6, 2.2), 180)
			return true
		"bubble":
			_pop(s)
		"trap":
			# 방울에 갇혀 잠깐 떠오름
			_pop(s)
			e.hurt(s.dmg, Vector2(d.x * 120, -760), s.p)
			e.stun = maxf(e.stun, 1.0)
			return true
	e.hurt(s.dmg, kb, s.p, head)
	if s.boss:
		after(0.35, func() -> void: f.armed = true)
	return true


func _pop(s: Shot) -> void:
	game.fx.ring(s.p, s.r * 1.6, Color(0.9, 1.5, 1.8), 0.22)
	game.fx.sparks(s.p, Vector2.ZERO, 8, Color(1.0, 1.6, 1.9), 300)
	game.sfx.play("tick", -2.0)


func _process(_d: float) -> void:
	queue_redraw()


func _draw() -> void:
	for o in clouds:
		var k := minf(1.0, minf(o.t * 2.0, (2.4 - o.t) * 5.0 + 0.1))
		for i in 9:
			var q := Vector2.from_angle(i * 2.4 + time * (0.5 if i % 2 == 0 else -0.4)) * (14.0 + i * 6.5) * k
			draw_circle(o.p + q * Vector2(1.15, 0.7), (34.0 - i * 1.5) * k, Color(0.45, 0.85, 0.2, 0.17))
		for i in 5:
			var u := fposmod(time * 0.7 + i * 0.23, 1.0)
			draw_circle(o.p + Vector2(sin(i * 2.1) * 55, 30 - u * 75), 4.0 * sin(u * PI) * k, Color(0.9, 1.7, 0.4, 0.8))
	for o in storms:
		var k := minf(1.0, minf(o.t * 3.0, (3.0 - o.t) * 6.0 + 0.1))
		var lit := 1.0 + (1.2 if fmod(time, 0.9) < 0.06 or (o.t < 0.55 and o.t > 0.35 and fmod(time, 0.1) < 0.05) else 0.0)
		for i in 7:
			var q := Vector2(-66 + i * 22, sin(i * 1.7 + time * 2.0) * 6.0 - (14.0 if i % 2 == 1 else 0.0))
			draw_circle(o.p + q * k, (30.0 - absf(i - 3) * 3.0) * k, Color(0.22 * lit, 0.24 * lit, 0.32 * lit, 0.95))
		for i in 5:
			draw_circle(o.p + Vector2(-48 + i * 24, -18) * k, 20.0 * k, Color(0.36 * lit, 0.38 * lit, 0.48 * lit, 0.9))
	for o in holes:
		var k := minf(1.0, minf(o.t * 3.0, (2.3 - o.t) * 4.0 + 0.05))
		for i in 5:
			var r := (150.0 - i * 24.0) * k
			draw_arc(o.p, maxf(1.0, r), time * (3.0 + i) + i, time * (3.0 + i) + i + 4.2, 40, Color(0.9 + i * 0.2, 0.5, 1.9 + i * 0.15, 0.25 + i * 0.14), 7 - i)
		draw_circle(o.p, 46 * k, Color("07040f"))
		draw_arc(o.p, 47 * k + 0.5, 0, TAU, 40, Color(2.2, 1.5, 3.0), 4)
	for o in tethers:
		var a := o.who.pos[Fighter.NECK]
		var b2 := o.who.foe.pos[Fighter.NECK]
		var pts := PackedVector2Array()
		var nrm := (b2 - a).orthogonal().normalized()
		for i in 17:
			var u := i / 16.0
			pts.append(a.lerp(b2, u) + nrm * sin(u * 18.0 - time * 20.0) * 6.0 * sin(u * PI))
		draw_polyline(pts, Color(1.6, 0.2, 0.4, 0.5), 9)
		draw_polyline(pts, Color(2.6, 0.6, 0.8), 3.5)
	for b in beams:
		if b.a == b.b:
			continue
		if b.t > 0.55:
			draw_line(b.a, b.b, Color(2.0, 0.5, 1.1, 0.5), 2)
			draw_circle(b.a, 16 * (0.75 - b.t) / 0.2 + 2, Color(2.6, 1.0, 1.8))
		else:
			var w := 1.0 + 0.2 * sin(time * 80.0)
			draw_line(b.a, b.b, Color(1.6, 0.3, 0.9, 0.35), 46 * w)
			draw_line(b.a, b.b, Color(2.4, 0.6, 1.4), 24 * w)
			draw_line(b.a, b.b, Color(2.8, 2.4, 2.7), 10 * w)
			draw_circle(b.a, 24 * w, Color(2.8, 1.8, 2.3))
	for s in shots:
		var d := s.v.normalized()
		if s.kind == "hook":
			var a := s.who.muzzle()
			draw_line(a, s.p, Weapons.INK, 5)
			draw_line(a, s.p, Color("d9b98a"), 2.6)
		elif s.kind in ["lure", "bigline"]:
			var a := s.who.muzzle()
			draw_line(a, s.p, Color(1, 1, 1, 0.8), 1.6)
		elif s.kind in ["yoyo", "orbit"]:
			draw_line(s.who.pos[Fighter.HR], s.p, Color(1, 1, 1, 0.75), 1.6)
		draw_set_transform(s.p, d.angle())
		match s.kind:
			"arrow": Weapons.arrow(self, Vector2(-48, 0))
			"spear":
				draw_set_transform(s.p - d * 108, d.angle())
				Weapons.paint(self, "spear", time)
			"pellet":
				draw_line(Vector2(-26, 0), Vector2.ZERO, Color(2.2, 1.3, 0.4, 0.7), 4)
				draw_circle(Vector2.ZERO, 3.5, Color(2.6, 2.1, 1.0))
			"bolt":
				draw_line(Vector2(-38, 0), Vector2.ZERO, Color(2.2, 0.4, 1.1, 0.5), 12)
				draw_line(Vector2(-34, 0), Vector2.ZERO, Color(2.8, 1.6, 2.2), 5)
			"rain":
				draw_line(Vector2(-22, 0), Vector2.ZERO, Color(0.8, 1.4, 2.0, 0.75), 2.5)
			"shard":
				draw_colored_polygon(PackedVector2Array([Vector2(-24, 0), Vector2(0, -8), Vector2(18, 0), Vector2(0, 8)]), Color(0.9, 1.7, 2.0))
				draw_colored_polygon(PackedVector2Array([Vector2(-18, 1), Vector2(16, 1), Vector2(0, 6)]), Color("6cc3e6"))
			"rocket":
				draw_colored_polygon(PackedVector2Array([Vector2(-22, -6), Vector2(-46 - randf() * 16, 0), Vector2(-22, 6)]), Color(2.6, 1.3, 0.4))
				draw_rect(Rect2(-24, -8, 36, 16), Weapons.INK)
				draw_rect(Rect2(-22, -6, 33, 12), Color("e9edf5"))
				draw_colored_polygon(PackedVector2Array([Vector2(11, -8), Vector2(25, 0), Vector2(11, 8)]), Color("e8433f"))
				draw_colored_polygon(PackedVector2Array([Vector2(-22, -6), Vector2(-30, -14), Vector2(-12, -6)]), Color("e8433f"))
				draw_colored_polygon(PackedVector2Array([Vector2(-22, 6), Vector2(-30, 14), Vector2(-12, 6)]), Color("e8433f"))
			"bomb":
				draw_set_transform(s.p, s.age * 7.0)
				Weapons.bomb(self, Vector2.ZERO, time)
				if s.life - s.age < 0.45 and fmod(s.age, 0.12) < 0.06:
					draw_circle(Vector2.ZERO, 11.5, Color(2.2, 0.7, 0.5))
			"hook": Weapons.hook_head(self, Vector2(-8, 0))
			"boom":
				draw_set_transform(s.p)
				draw_circle(Vector2.ZERO, 25, Color(1.5, 0.7, 1.2, 0.18))
				Weapons.boomerang(self, Vector2.ZERO, s.rot)
			"flame":
				var u := s.age / s.life
				draw_circle(Vector2.ZERO, 8 + 18 * u, Color(2.0, 0.6 - 0.3 * u, 0.12, 0.55 * (1.0 - u * 0.8)))
				draw_circle(Vector2.ZERO, (6 + 8 * u) * (1.0 - u * 0.6), Color(2.6, 1.7, 0.5, 0.9 * (1.0 - u)))
			"fist":
				draw_colored_polygon(PackedVector2Array([Vector2(-18, -7), Vector2(-46 - randf() * 18, 0), Vector2(-18, 7)]), Color(2.6, 1.3, 0.4))
				draw_set_transform(s.p, d.angle(), Vector2(1.25, 1.25 * (1.0 if d.x >= 0.0 else -1.0)))
				Weapons.glove(self, Vector2(-4, 0))
			"flask":
				draw_set_transform(s.p, s.age * 8.0)
				Weapons.flask(self, Vector2.ZERO, time)
			"reap":
				var fade := clampf((s.life - s.age) * 5.0, 0.0, 1.0)
				for k in 3:
					draw_arc(Vector2(-26 - k * 13, 0), 40 - k * 4, -1.15, 1.15, 22, Color(2.0, 0.55, 0.95, (0.95 - k * 0.32) * fade), 11 - k * 3)
			"star":
				draw_set_transform(s.p)
				Weapons.shuriken(self, Vector2.ZERO, s.age * 28.0)
			"snipe":
				draw_line(Vector2(-95, 0), Vector2.ZERO, Color(1.9, 2.2, 1.3, 0.4), 7)
				draw_line(Vector2(-60, 0), Vector2.ZERO, Color(2.4, 2.5, 1.9), 3)
			"bubble", "trap":
				draw_set_transform(s.p)
				Weapons.bubble(self, Vector2.ZERO, s.r, time)
			"yoyo", "orbit":
				draw_set_transform(s.p)
				Weapons.yoyo(self, Vector2.ZERO, time)
			"pull":
				for k in 3:
					draw_arc(Vector2(-k * 12, 0), 14 - k * 3, -1.1, 1.1, 12, Color(2.2, 0.6, 0.5, 0.9 - k * 0.25), 4)
			"gear":
				draw_set_transform(s.p)
				Weapons.gear(self, Vector2.ZERO, s.age * 14.0)
			"gust":
				var fade := clampf((s.life - s.age) * 6.0, 0.0, 1.0)
				for k in 3:
					draw_arc(Vector2(-k * 14, 0), 24 - k * 4, -1.0, 1.0, 14, Color(1.2, 2.0, 1.7, (0.8 - k * 0.22) * fade), 5 - k)
			"card":
				draw_set_transform(s.p)
				Weapons.card(self, Vector2.ZERO, s.age * 20.0)
			"sthrow":
				draw_set_transform(s.p)
				draw_circle(Vector2.ZERO, 34, Color(0.8, 1.1, 2.0, 0.18))
				draw_set_transform(s.p + Vector2(-20, 0).rotated(s.rot), s.rot)
				Weapons.paint(self, "shield", time)
			"spcard":
				draw_set_transform(s.p)
				var cc: Color = CARD_COLS[s.tag]
				draw_circle(Vector2.ZERO, 30, Color(Weapons.glow(cc, 1.4), 0.3))
				draw_set_transform(s.p, 0.0, Vector2(1.5, 1.5))
				Weapons.card(self, Vector2.ZERO, s.age * 14.0, cc)
			"web":
				draw_line(Vector2(-30, 0), Vector2.ZERO, Color(1, 1, 1, 0.6), 2)
				draw_set_transform(s.p)
				Weapons.web(self, Vector2.ZERO, 10)
			"net":
				draw_set_transform(s.p, s.age * 3.0)
				Weapons.web(self, Vector2.ZERO, s.r)
			"shout":
				var fade := clampf((s.life - s.age) * 6.0, 0.0, 1.0)
				for k in 3:
					draw_arc(Vector2(-14 - k * 12, 0), s.r - k * 3, -0.95, 0.95, 20, Color(2.4, 2.2, 0.6, (0.95 - k * 0.28) * fade), 7 - k * 1.5)
			"tornado":
				draw_set_transform(s.p)
				var fade := clampf((s.life - s.age) * 3.0, 0.0, 1.0) * clampf(s.age * 5.0, 0.0, 1.0)
				for k in 7:
					var y := 50.0 - k * 18.0
					var wd := 14.0 + k * 7.0
					var sx := sin(time * 9.0 + k) * 6.0
					draw_arc(Vector2(sx, y), wd, time * 14.0 + k, time * 14.0 + k + 4.5, 18, Color(1.2, 1.9, 1.7, 0.75 * fade), 5)
			"tsunami":
				draw_set_transform(s.p, 0.0, Vector2(1.0 if s.v.x >= 0.0 else -1.0, 1.0))
				var fade := clampf((s.life - s.age) * 3.0, 0.0, 1.0)
				var wp := PackedVector2Array([Vector2(-90, 48)])
				for i in range(1, 13):
					var u := i / 12.0
					wp.append(Vector2(lerpf(-90, 50, u), 48 - sin(u * PI * 0.85) * 120 - sin(time * 10.0 + i) * 4))
				wp.append(Vector2(64, -40))
				wp.append(Vector2(60, 48))
				draw_colored_polygon(wp, Color(0.25, 0.6, 1.0, 0.75 * fade))
				draw_polyline(wp, Color(1.4, 1.8, 2.2, fade), 4)
				for i in 5:
					draw_circle(Vector2(randf_range(-60, 60), randf_range(-70, 40)), randf_range(3, 7), Color(1.6, 1.9, 2.2, 0.8 * fade))
			"lure":
				draw_set_transform(s.p)
				draw_circle(Vector2.ZERO, 7, Weapons.INK)
				draw_circle(Vector2.ZERO, 5.5, Color.WHITE)
				draw_colored_polygon(PackedVector2Array([Vector2(-5.5, 0), Vector2(5.5, 0), Vector2(4, -4), Vector2(0, -5.5), Vector2(-4, -4)]), Color("e8433f"))
			"bigline":
				draw_set_transform(s.p, d.angle())
				Weapons.hook_head(self, Vector2(-8, 0))
			"gorb":
				draw_set_transform(s.p)
				draw_circle(Vector2.ZERO, 18, Color(0.8, 0.5, 2.0, 0.25))
				draw_circle(Vector2.ZERO, 10, Color(1.3, 1.0, 2.6))
				draw_arc(Vector2.ZERO, 14, time * 8.0, time * 8.0 + 4.0, 16, Color(1.8, 1.5, 2.8), 3)
			"note":
				draw_set_transform(s.p + Vector2(0, sin(s.age * 18.0) * 8.0))
				draw_circle(Vector2(-4, 6), 7, Weapons.INK)
				draw_circle(Vector2(-4, 6), 5, Color(1.0, 2.2, 1.6))
				draw_line(Vector2(1.5, 6), Vector2(1.5, -14), Weapons.INK, 3)
				draw_line(Vector2(1.5, -14), Vector2(9, -9), Weapons.INK, 3)
			"banana":
				draw_set_transform(s.p, s.age * 10.0)
				Weapons.banana(self, Vector2.ZERO, 0.0)
			"peel":
				draw_set_transform(s.p)
				Weapons.banana(self, Vector2(0, -2), 0.0, 0.45)
			"dove":
				draw_set_transform(s.p, 0.0, Vector2(1.0 if s.v.x >= 0.0 else -1.0, 1.0))
				var fl := sin(time * 24.0) * 8.0
				draw_colored_polygon(PackedVector2Array([Vector2(-14, 0), Vector2(0, -6), Vector2(12, -2), Vector2(14, 2), Vector2(0, 6)]), Color("fafaff"))
				draw_colored_polygon(PackedVector2Array([Vector2(-4, -2), Vector2(6, -2), Vector2(-2, -12 - fl)]), Color("e6e6f2"))
				draw_colored_polygon(PackedVector2Array([Vector2(14, 0), Vector2(19, 2), Vector2(14, 3)]), Color("f0a040"))
				draw_circle(Vector2(9, -1), 1.5, Weapons.INK)
			"bunny":
				draw_set_transform(s.p)
				Weapons.bunny(self, Vector2.ZERO, time)
			"batshot":
				draw_set_transform(s.p, 0.0, Vector2(1.0 if s.v.x >= 0.0 else -1.0, 1.0))
				var fl := sin(time * 30.0) * 7.0
				for sg: float in [-1.0, 1.0]:
					draw_colored_polygon(PackedVector2Array([Vector2(0, 0), Vector2(sg * 16, -6 - fl), Vector2(sg * 12, 4), Vector2(sg * 6, 2)]), Color("3c1c2c"))
				draw_circle(Vector2.ZERO, 6, Color("5a2a3e"))
				draw_circle(Vector2(2, -1), 1.5, Color(2.4, 0.5, 0.5))
			"bigbomb":
				draw_set_transform(s.p, s.age * 5.0, Vector2(1.7, 1.7))
				Weapons.bomb(self, Vector2.ZERO, time)
				if s.life - s.age < 0.6 and fmod(s.age, 0.12) < 0.06:
					draw_circle(Vector2.ZERO, 11.5, Color(2.2, 0.7, 0.5))
			"fish":
				draw_set_transform(s.p, d.angle(), Vector2(1, 1 if d.x >= 0.0 else -1))
				Weapons.tuna(self, Vector2.ZERO, 0.42, time + s.age * 2.0)
			"snow":
				draw_set_transform(s.p)
				Weapons.snowball(self, Vector2.ZERO, 11.0, s.age * 10.0)
			"avalanche":
				draw_set_transform(s.p)
				Weapons.snowball(self, Vector2.ZERO, s.r, s.rot)
			"fireball":
				draw_circle(Vector2(-10, 0), 16, Color(2.0, 0.6, 0.15, 0.35))
				draw_circle(Vector2.ZERO, 11, Color(2.4, 1.1, 0.3))
				draw_circle(Vector2(3, 0), 6, Color(2.8, 2.2, 1.0))
			"meteor":
				draw_circle(Vector2(-30, 0), 40, Color(2.0, 0.6, 0.15, 0.3))
				draw_circle(Vector2(-14, 0), 32, Color(2.4, 1.0, 0.3, 0.45))
				draw_set_transform(s.p)
				Weapons.rock(self, Vector2.ZERO, s.r, s.age * 6.0)
			"water":
				var u := s.age / s.life
				draw_circle(Vector2.ZERO, 7 + 9 * u, Color(0.5, 1.0, 1.9, 0.5 * (1.0 - u * 0.7)))
				draw_circle(Vector2(2, -2), (4 + 3 * u) * (1.0 - u * 0.5), Color(1.4, 1.8, 2.3, 0.85 * (1.0 - u)))
			"splash":
				var fade := clampf((s.life - s.age) * 5.0, 0.0, 1.0)
				draw_circle(Vector2.ZERO, s.r, Color(0.4, 0.9, 1.8, 0.45 * fade))
				for k in 3:
					draw_arc(Vector2(-k * 12, 0), s.r - k * 5, -1.1, 1.1, 16, Color(1.2, 1.7, 2.3, (0.9 - k * 0.25) * fade), 6 - k)
			"rocketlet":
				Weapons.firework_shell(self, Vector2(-8, 0), 0.0, time)
			"spark":
				var col := Color.from_hsv(s.rot, 0.75, 1.0) * 2.2
				col.a = 1.0
				draw_line(Vector2(-14, 0), Vector2.ZERO, Color(col, 0.5), 5)
				draw_circle(Vector2.ZERO, 4, col)
			"orb":
				draw_circle(Vector2.ZERO, 24, Color(1.0, 0.5, 2.0, 0.25))
				draw_arc(Vector2.ZERO, 16, time * 9, time * 9 + 4.5, 20, Color(1.8, 1.0, 2.8), 4)
				draw_circle(Vector2.ZERO, 11, Color("0b0614"))
	draw_set_transform(Vector2.ZERO)
