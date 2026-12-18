class_name Weapons
extends RefCounted
## 무기 데이터와 그림. 숫자만 바꿔도 밸런스를 조절할 수 있습니다.
## kind: melee(휘두르기) / thrust(찌르기) / flail(사슬) / ranged(발사)
## dmg 피해, kb 밀어내는 힘, cd 공격 간격(초), dur 휘두르는 시간, sp_cd 필살기 대기시간, rng AI가 노리는 거리

const DATA: Array[Dictionary] = [
	{"id": "sword", "name": "장검", "kind": "melee", "len": 82.0, "dmg": 19.0, "kb": 430.0, "cd": 0.42, "dur": 0.24, "sp": "돌진 베기", "sp_cd": 4.0, "rng": 120.0, "col": Color("9fd4ff")},
	{"id": "hammer", "name": "대형 망치", "kind": "melee", "len": 84.0, "dmg": 31.0, "kb": 760.0, "cd": 0.5, "dur": 0.27, "sp": "지진 내려찍기", "sp_cd": 5.5, "rng": 120.0, "col": Color("ffb454")},
	{"id": "spear", "name": "장창", "kind": "thrust", "len": 112.0, "dmg": 17.0, "kb": 400.0, "cd": 0.5, "dur": 0.26, "sp": "창 던지기", "sp_cd": 3.6, "rng": 160.0, "col": Color("7fe0b0")},
	{"id": "flail", "name": "철퇴", "kind": "flail", "len": 92.0, "dmg": 26.0, "kb": 640.0, "cd": 0.6, "dur": 0.34, "sp": "회오리 철퇴", "sp_cd": 5.0, "rng": 125.0, "col": Color("c9a3ff")},
	{"id": "saber", "name": "광선검", "kind": "melee", "len": 84.0, "dmg": 14.0, "kb": 320.0, "cd": 0.34, "dur": 0.2, "sp": "순간이동 베기", "sp_cd": 4.2, "rng": 120.0, "col": Color("5dffb0")},
	{"id": "bat", "name": "야구 방망이", "kind": "melee", "len": 76.0, "dmg": 22.0, "kb": 900.0, "cd": 0.5, "dur": 0.26, "sp": "홈런 스윙", "sp_cd": 5.0, "rng": 115.0, "col": Color("ffcf8a")},
	{"id": "bow", "name": "활", "kind": "ranged", "len": 30.0, "dmg": 11.0, "kb": 280.0, "cd": 0.68, "dur": 0.2, "sp": "화살비", "sp_cd": 5.5, "rng": 520.0, "col": Color("ffe07a")},
	{"id": "shotgun", "name": "산탄총", "kind": "ranged", "len": 52.0, "dmg": 3.4, "kb": 150.0, "cd": 0.85, "dur": 0.2, "sp": "더블 배럴", "sp_cd": 5.0, "rng": 260.0, "col": Color("ff9c6b")},
	{"id": "rocket", "name": "로켓포", "kind": "ranged", "len": 58.0, "dmg": 17.0, "kb": 820.0, "cd": 1.25, "dur": 0.2, "sp": "유도탄 3연발", "sp_cd": 6.5, "rng": 480.0, "col": Color("ff6f5e")},
	{"id": "laser", "name": "레이저 총", "kind": "ranged", "len": 46.0, "dmg": 6.0, "kb": 170.0, "cd": 0.4, "dur": 0.15, "sp": "관통 광선", "sp_cd": 6.0, "rng": 480.0, "col": Color("ff5fa8")},
	{"id": "bomb", "name": "폭탄", "kind": "ranged", "len": 14.0, "dmg": 18.0, "kb": 900.0, "cd": 1.0, "dur": 0.25, "sp": "초대형 폭탄", "sp_cd": 6.5, "rng": 380.0, "col": Color("ffd04a")},
	{"id": "ice", "name": "얼음 지팡이", "kind": "ranged", "len": 70.0, "dmg": 10.0, "kb": 220.0, "cd": 0.55, "dur": 0.2, "sp": "빙결 폭발", "sp_cd": 6.0, "rng": 400.0, "col": Color("8fe9ff")},
	{"id": "zap", "name": "번개 지팡이", "kind": "ranged", "len": 70.0, "dmg": 9.0, "kb": 230.0, "cd": 0.75, "dur": 0.2, "sp": "낙뢰", "sp_cd": 5.5, "rng": 330.0, "col": Color("fff06a")},
	{"id": "hook", "name": "갈고리", "kind": "ranged", "len": 34.0, "dmg": 14.0, "kb": 700.0, "cd": 0.85, "dur": 0.2, "sp": "로켓 돌진", "sp_cd": 3.8, "rng": 380.0, "col": Color("9db8d8")},
	{"id": "boom", "name": "부메랑", "kind": "ranged", "len": 34.0, "dmg": 17.0, "kb": 400.0, "cd": 0.5, "dur": 0.2, "sp": "부메랑 세 개", "sp_cd": 5.0, "rng": 400.0, "col": Color("ff9ad0")},
	{"id": "hole", "name": "블랙홀 지팡이", "kind": "ranged", "len": 70.0, "dmg": 9.0, "kb": 300.0, "cd": 0.9, "dur": 0.2, "sp": "블랙홀", "sp_cd": 7.0, "rng": 420.0, "col": Color("b27bff")},
	{"id": "scythe", "name": "사신의 낫", "kind": "melee", "len": 90.0, "dmg": 21.0, "kb": 420.0, "cd": 0.56, "dur": 0.28, "sp": "영혼 수확", "sp_cd": 5.0, "rng": 122.0, "col": Color("ff6f91")},
	{"id": "glove", "name": "권투 글러브", "kind": "thrust", "len": 22.0, "dmg": 13.0, "kb": 400.0, "cd": 0.26, "dur": 0.17, "sp": "로켓 펀치", "sp_cd": 4.0, "rng": 88.0, "col": Color("ff5a4a")},
	{"id": "flame", "name": "화염방사기", "kind": "ranged", "len": 54.0, "dmg": 1.2, "kb": 26.0, "cd": 0.06, "dur": 0.2, "sp": "불기둥", "sp_cd": 5.5, "rng": 170.0, "col": Color("ff8a3c")},
	{"id": "minigun", "name": "기관총", "kind": "ranged", "len": 60.0, "dmg": 1.7, "kb": 60.0, "cd": 0.09, "dur": 0.2, "sp": "총알 폭풍", "sp_cd": 6.0, "rng": 420.0, "col": Color("d6dc7a")},
	{"id": "poison", "name": "독병", "kind": "ranged", "len": 14.0, "dmg": 10.0, "kb": 260.0, "cd": 0.95, "dur": 0.25, "sp": "독안개", "sp_cd": 6.5, "rng": 380.0, "col": Color("9be84a")},
	{"id": "katana", "name": "카타나", "kind": "melee", "len": 90.0, "dmg": 18.0, "kb": 380.0, "cd": 0.34, "dur": 0.2, "sp": "발도 반격", "sp_cd": 5.0, "rng": 124.0, "col": Color("ffd0dc")},
	{"id": "pan", "name": "프라이팬", "kind": "melee", "len": 66.0, "dmg": 21.0, "kb": 720.0, "cd": 0.4, "dur": 0.23, "sp": "프라이팬 강타", "sp_cd": 5.0, "rng": 105.0, "col": Color("ffe08a")},
	{"id": "guitar", "name": "전기 기타", "kind": "melee", "len": 82.0, "dmg": 25.0, "kb": 600.0, "cd": 0.5, "dur": 0.27, "sp": "혼돈의 연주", "sp_cd": 5.0, "rng": 118.0, "col": Color("ff7ad9")},
	{"id": "fish", "name": "참치", "kind": "melee", "len": 86.0, "dmg": 23.0, "kb": 800.0, "cd": 0.56, "dur": 0.28, "sp": "물고기 떼", "sp_cd": 5.5, "rng": 120.0, "col": Color("7cc4ff")},
	{"id": "shuriken", "name": "수리검", "kind": "ranged", "len": 18.0, "dmg": 6.0, "kb": 160.0, "cd": 0.42, "dur": 0.2, "sp": "단검 베기", "sp_cd": 3.8, "rng": 400.0, "col": Color("b8c8e6")},
	{"id": "sniper", "name": "저격총", "kind": "ranged", "len": 72.0, "dmg": 18.0, "kb": 480.0, "cd": 1.6, "dur": 0.2, "sp": "조준 사격", "sp_cd": 6.5, "rng": 620.0, "col": Color("a8e08c")},
	{"id": "bubble", "name": "비눗방울 총", "kind": "ranged", "len": 46.0, "dmg": 8.5, "kb": 200.0, "cd": 0.48, "dur": 0.2, "sp": "거대 방울", "sp_cd": 6.0, "rng": 380.0, "col": Color("a6e8ff")},
	{"id": "trident", "name": "삼지창", "kind": "thrust", "len": 106.0, "dmg": 18.0, "kb": 430.0, "cd": 0.52, "dur": 0.27, "sp": "해일", "sp_cd": 5.5, "rng": 155.0, "col": Color("5fd4ff")},
	{"id": "umbrella", "name": "우산", "kind": "melee", "len": 78.0, "dmg": 15.0, "kb": 380.0, "cd": 0.4, "dur": 0.23, "sp": "폭우 구름", "sp_cd": 8.0, "rng": 115.0, "col": Color("ffb0d8")},
	{"id": "yoyo", "name": "요요", "kind": "ranged", "len": 20.0, "dmg": 9.0, "kb": 320.0, "cd": 0.5, "dur": 0.2, "sp": "요요 궤도", "sp_cd": 5.5, "rng": 300.0, "col": Color("ff6b6b")},
	{"id": "magnet", "name": "자석", "kind": "ranged", "len": 40.0, "dmg": 8.0, "kb": 460.0, "cd": 0.55, "dur": 0.2, "sp": "무기 압수", "sp_cd": 7.0, "rng": 360.0, "col": Color("ff5a5a")},
	{"id": "clock", "name": "회중시계", "kind": "ranged", "len": 24.0, "dmg": 9.0, "kb": 260.0, "cd": 0.5, "dur": 0.2, "sp": "시간 정지", "sp_cd": 8.0, "rng": 420.0, "col": Color("ffd76a")},
	{"id": "shield", "name": "방패", "kind": "thrust", "len": 30.0, "dmg": 14.0, "kb": 650.0, "cd": 0.5, "dur": 0.22, "sp": "철벽 / 방패 던지기", "sp_cd": 6.5, "rng": 92.0, "col": Color("8fb4ff")},
	{"id": "drill", "name": "드릴", "kind": "thrust", "len": 74.0, "dmg": 15.0, "kb": 380.0, "cd": 0.32, "dur": 0.2, "sp": "땅굴 기습", "sp_cd": 5.5, "rng": 120.0, "col": Color("ffc16b")},
	{"id": "fan", "name": "태풍 부채", "kind": "ranged", "len": 40.0, "dmg": 8.0, "kb": 900.0, "cd": 0.5, "dur": 0.2, "sp": "토네이도", "sp_cd": 6.0, "rng": 280.0, "col": Color("9ef0d0")},
	{"id": "card", "name": "마술 카드", "kind": "ranged", "len": 22.0, "dmg": 7.5, "kb": 240.0, "cd": 0.48, "dur": 0.2, "sp": "운명의 카드", "sp_cd": 5.0, "rng": 450.0, "col": Color("ff8a8a")},
	{"id": "web", "name": "거미줄 발사기", "kind": "ranged", "len": 36.0, "dmg": 6.0, "kb": 160.0, "cd": 0.5, "dur": 0.2, "sp": "거미줄 그물", "sp_cd": 6.0, "rng": 380.0, "col": Color("e8e8f0")},
	{"id": "megaphone", "name": "확성기", "kind": "ranged", "len": 44.0, "dmg": 6.0, "kb": 620.0, "cd": 0.55, "dur": 0.2, "sp": "고함", "sp_cd": 6.0, "rng": 250.0, "col": Color("fff06a")},
	{"id": "chicken", "name": "고무 닭", "kind": "melee", "len": 62.0, "dmg": 11.0, "kb": 380.0, "cd": 0.26, "dur": 0.17, "sp": "꼬꼬댁!", "sp_cd": 6.5, "rng": 108.0, "col": Color("ffd84a")},
	{"id": "rod", "name": "낚싯대", "kind": "ranged", "len": 70.0, "dmg": 11.0, "kb": 380.0, "cd": 0.6, "dur": 0.2, "sp": "월척!", "sp_cd": 5.5, "rng": 380.0, "col": Color("8fd0ff")},
	{"id": "nunchaku", "name": "쌍절곤", "kind": "melee", "len": 60.0, "dmg": 12.0, "kb": 360.0, "cd": 0.24, "dur": 0.16, "sp": "광폭화", "sp_cd": 7.0, "rng": 105.0, "col": Color("ffb04a")},
	{"id": "gravity", "name": "중력 지팡이", "kind": "ranged", "len": 70.0, "dmg": 10.0, "kb": 300.0, "cd": 0.55, "dur": 0.2, "sp": "중력 짓누르기", "sp_cd": 8.5, "rng": 420.0, "col": Color("a98bff")},
	{"id": "flute", "name": "피리", "kind": "ranged", "len": 50.0, "dmg": 9.0, "kb": 220.0, "cd": 0.42, "dur": 0.2, "sp": "자장가", "sp_cd": 7.5, "rng": 420.0, "col": Color("8fffd0")},
	{"id": "banana", "name": "바나나", "kind": "ranged", "len": 20.0, "dmg": 11.0, "kb": 300.0, "cd": 0.7, "dur": 0.2, "sp": "바나나 폭풍", "sp_cd": 6.0, "rng": 380.0, "col": Color("ffe14a")},
	{"id": "hat", "name": "마법 모자", "kind": "ranged", "len": 34.0, "dmg": 9.0, "kb": 260.0, "cd": 0.5, "dur": 0.2, "sp": "토끼 소환", "sp_cd": 6.0, "rng": 450.0, "col": Color("c79bff")},
	{"id": "chainsaw", "name": "전기톱", "kind": "thrust", "len": 78.0, "dmg": 9.0, "kb": 220.0, "cd": 0.2, "dur": 0.16, "sp": "폭주 돌진", "sp_cd": 5.0, "rng": 115.0, "col": Color("ff8a3c")},
	{"id": "vampire", "name": "흡혈 지팡이", "kind": "ranged", "len": 70.0, "dmg": 9.0, "kb": 240.0, "cd": 0.5, "dur": 0.2, "sp": "생명 흡수", "sp_cd": 7.0, "rng": 400.0, "col": Color("ff4a6a")},
	{"id": "snowball", "name": "눈덩이", "kind": "ranged", "len": 16.0, "dmg": 9.0, "kb": 260.0, "cd": 0.55, "dur": 0.2, "sp": "눈사태", "sp_cd": 6.5, "rng": 380.0, "col": Color("c8ecff")},
	{"id": "meteor", "name": "운석 지팡이", "kind": "ranged", "len": 70.0, "dmg": 10.0, "kb": 380.0, "cd": 0.8, "dur": 0.2, "sp": "운석 낙하", "sp_cd": 7.0, "rng": 440.0, "col": Color("ff7a3a")},
	{"id": "water", "name": "물총", "kind": "ranged", "len": 50.0, "dmg": 0.8, "kb": 70.0, "cd": 0.07, "dur": 0.2, "sp": "물대포 점프", "sp_cd": 5.0, "rng": 240.0, "col": Color("5ab8ff")},
	{"id": "firework", "name": "폭죽 발사기", "kind": "ranged", "len": 56.0, "dmg": 7.0, "kb": 260.0, "cd": 0.75, "dur": 0.2, "sp": "불꽃놀이", "sp_cd": 6.5, "rng": 460.0, "col": Color("ff5fd2")},
	{"id": "pickaxe", "name": "곡괭이", "kind": "melee", "len": 90.0, "dmg": 25.0, "kb": 600.0, "cd": 0.4, "dur": 0.26, "sp": "벽 세우기", "sp_cd": 6.0, "rng": 125.0, "col": Color("c9a27a")},
]

const INK := Color("1c1c2e")
const STEEL := Color("d5dfec")
const STEEL_D := Color("8d9bb3")
const WOOD := Color("9a6239")
const WOOD_D := Color("6b4026")
const GOLD := Color("ffc94a")


static func index_of(id: String) -> int:
	for i in DATA.size():
		if DATA[i]["id"] == id:
			return i
	return 0


static func _ln(c: CanvasItem, x1: float, y1: float, x2: float, y2: float, col: Color, w: float) -> void:
	c.draw_line(Vector2(x1, y1), Vector2(x2, y2), col, w)
	if w > 3.0:
		c.draw_circle(Vector2(x1, y1), w * 0.5, col)
		c.draw_circle(Vector2(x2, y2), w * 0.5, col)


## 외곽선이 있는 다각형
static func _pg(c: CanvasItem, pts: PackedVector2Array, col: Color, edge := 2.5) -> void:
	c.draw_colored_polygon(pts, col)
	if edge > 0.0:
		var o := pts.duplicate()
		o.append(pts[0])
		c.draw_polyline(o, INK, edge)


static func _v(a: Array) -> PackedVector2Array:
	var r := PackedVector2Array()
	for i in range(0, a.size(), 2):
		r.append(Vector2(a[i], a[i + 1]))
	return r


static func glow(col: Color, k := 2.0) -> Color:
	return Color(col.r * k, col.g * k, col.b * k, col.a)


## 손을 원점, 무기가 뻗는 쪽을 +x로 두고 그립니다.
static func paint(c: CanvasItem, id: String, t: float) -> void:
	match id:
		"sword":
			_pg(c, _v([10, -5, 70, -5, 84, 0, 70, 5, 10, 5]), STEEL)
			c.draw_colored_polygon(_v([12, 0, 72, 0, 82, 0.5, 70, 3.5, 12, 3.5]), STEEL_D)
			c.draw_line(Vector2(14, -2.5), Vector2(68, -2.5), Color(1.3, 1.35, 1.5), 1.6)
			_ln(c, -10, 0, 8, 0, INK, 8)
			_ln(c, -9, 0, 8, 0, WOOD, 4.5)
			_pg(c, _v([6, -13, 12, -12, 12, 12, 6, 13]), GOLD)
			c.draw_circle(Vector2(-12, 0), 5, INK)
			c.draw_circle(Vector2(-12, 0), 3.2, Color("e8433f"))
		"hammer":
			_ln(c, -14, 0, 66, 0, INK, 9)
			_ln(c, -13, 0, 66, 0, WOOD, 5.5)
			c.draw_line(Vector2(-10, -1.5), Vector2(60, -1.5), Color("c58a55"), 1.6)
			_pg(c, _v([60, -27, 92, -27, 96, -21, 96, 21, 92, 27, 60, 27, 57, 21, 57, -21]), Color("7d879c"))
			c.draw_colored_polygon(_v([60, 5, 94, 5, 94, 20, 91, 25, 61, 25, 59, 20]), Color("596177"))
			c.draw_colored_polygon(_v([61, -24, 91, -24, 93, -18, 60, -18]), Color("b6c1d6"))
			_pg(c, _v([69, -27, 82, -27, 82, 27, 69, 27]), GOLD, 2.0)
		"spear":
			_ln(c, -40, 0, 88, 0, INK, 7.5)
			_ln(c, -40, 0, 88, 0, WOOD, 4.5)
			_ln(c, 2, 0, 14, 0, Color("2f9c74"), 5.5)
			c.draw_colored_polygon(_v([80, 2, 70, 17, 66, 8, 60, 12, 72, 1]), Color("e8433f"))
			_pg(c, _v([84, -4, 92, -10, 116, 0, 92, 10, 84, 4]), STEEL)
			c.draw_colored_polygon(_v([88, 0, 113, 0, 92, 7.5]), STEEL_D)
		"flail":
			_ln(c, -14, 0, 16, 0, INK, 9)
			_ln(c, -13, 0, 16, 0, WOOD_D, 5.5)
			_ln(c, 12, 0, 18, 0, GOLD, 7)
		"saber":
			_ln(c, -12, 0, 10, 0, INK, 9)
			_ln(c, -11, 0, 9, 0, Color("a9b3c6"), 6)
			c.draw_line(Vector2(-5, -3), Vector2(-5, 3), INK, 2)
			c.draw_line(Vector2(0, -3), Vector2(0, 3), INK, 2)
			var k := 1.0 + 0.1 * sin(t * 40.0)
			_ln(c, 14, 0, 84, 0, Color(0.2, 1.0, 0.55, 0.28), 17 * k)
			_ln(c, 14, 0, 84, 0, Color(0.5, 2.6, 1.3), 8 * k)
			_ln(c, 15, 0, 83, 0, Color(1.9, 2.4, 2.1), 3.5)
		"bat":
			_pg(c, _v([-12, -4, -8, -4, 34, -5.5, 66, -9, 75, -6, 78, 0, 75, 6, 66, 9, 34, 5.5, -8, 4, -12, 4]), Color("e2a565"))
			c.draw_colored_polygon(_v([34, 1, 74, 1, 74, 5, 66, 7.5, 34, 4.2]), Color("b87a41"))
			c.draw_line(Vector2(40, -4), Vector2(66, -6), Color("ffd9a3"), 2)
			for i in 4:
				c.draw_line(Vector2(-8 + i * 5, -4), Vector2(-5 + i * 5, 4), Color("3a4f8f"), 2.4)
		"bow":
			var arc := PackedVector2Array()
			for i in 15:
				var a := lerpf(-1.25, 1.25, i / 14.0)
				arc.append(Vector2(cos(a) * 34 - 16, sin(a) * 40))
			c.draw_line(arc[0], Vector2(-12, 0), Color("f2ead6"), 1.6)
			c.draw_line(arc[14], Vector2(-12, 0), Color("f2ead6"), 1.6)
			c.draw_polyline(arc, INK, 8)
			c.draw_polyline(arc, Color("b8773f"), 4.5)
			_ln(c, 17, -6, 17, 6, Color("3f7d5a"), 7)
			arrow(c, Vector2(-12, 0))
		"shotgun":
			_pg(c, _v([-24, 2, -8, -5, 6, -5, 6, 5, -6, 6, -22, 14]), WOOD)
			_pg(c, _v([2, -7, 54, -7, 54, 1, 2, 3]), Color("59627a"))
			c.draw_line(Vector2(4, -5), Vector2(53, -5), Color("a5b0c8"), 2)
			_pg(c, _v([20, 1, 40, 0, 40, 7, 20, 8]), WOOD_D)
		"rocket":
			_pg(c, _v([-30, -10, 46, -10, 56, -14, 56, 12, 46, 8, -30, 8, -38, 12, -38, -14]), Color("6f8a52"))
			c.draw_colored_polygon(_v([-29, 1, 46, 1, 55, 4, 55, 10, 46, 6.5, -29, 6.5]), Color("4d6339"))
			c.draw_rect(Rect2(6, -9, 8, 16), GOLD)
			_pg(c, _v([-4, 8, 4, 8, 2, 19, -5, 19]), Color("3c4457"))
			_pg(c, _v([14, -18, 26, -18, 26, -10, 14, -10]), Color("3c4457"))
			c.draw_circle(Vector2(52, -1), 6, Color("e8433f"))
		"laser":
			_pg(c, _v([-10, -7, 22, -9, 34, -5, 34, 3, 12, 5, 5, 5, 2, 17, -7, 17, -5, 4]), Color("f1f3fa"))
			c.draw_colored_polygon(_v([-6, 0, 32, -1, 32, 2, 12, 4, -5, 4]), Color("b9bfd4"))
			_ln(c, 2, -3, 20, -4, Color(2.6, 0.7, 1.5), 4)
			_ln(c, 36, -1, 44, -1, Color("59627a"), 6)
			c.draw_circle(Vector2(47, -1), 3.6 + sin(t * 9.0), Color(2.6, 0.8, 1.6))
		"bomb":
			bomb(c, Vector2(12, 0), t)
		"ice":
			_staff(c, Color("4a7fb5"))
			_pg(c, _v([54, 0, 64, -11, 84, 0, 64, 11]), Color(0.75, 1.5, 1.8))
			c.draw_colored_polygon(_v([56, 1, 82, 1, 64, 9]), Color("5cb4de"))
			_pg(c, _v([56, -8, 62, -20, 67, -9]), Color("b9f2ff"), 2.0)
			_pg(c, _v([56, 8, 62, 20, 67, 9]), Color("79cdec"), 2.0)
		"zap":
			_staff(c, Color("6a5a3a"))
			c.draw_arc(Vector2(68, 0), 14, 0.6, TAU - 0.6, 20, INK, 7)
			c.draw_arc(Vector2(68, 0), 14, 0.6, TAU - 0.6, 20, GOLD, 4)
			c.draw_circle(Vector2(68, 0), 6 + sin(t * 20.0), Color(2.4, 2.1, 0.7))
		"hook":
			_pg(c, _v([-14, -9, 16, -9, 20, -5, 20, 6, 16, 9, 2, 9, 0, 20, -9, 20, -8, 9, -14, 9]), Color("59627a"))
			c.draw_circle(Vector2(0, 0), 7, INK)
			c.draw_circle(Vector2(0, 0), 5, GOLD)
			hook_head(c, Vector2(24, 0))
		"boom":
			boomerang(c, Vector2(16, 0), 0.0)
		"hole":
			_staff(c, Color("3d2b5e"))
			c.draw_arc(Vector2(68, 0), 14, t * 5.0, t * 5.0 + 4.6, 20, Color(1.5, 0.8, 2.6), 4)
			c.draw_circle(Vector2(68, 0), 9, Color("0b0614"))
			c.draw_arc(Vector2(68, 0), 9, 0, TAU, 20, Color(1.6, 1.0, 2.4), 1.6)

		"scythe":
			_ln(c, -30, 0, 88, 0, INK, 8)
			_ln(c, -30, 0, 88, 0, Color("4b3a5c"), 5)
			c.draw_line(Vector2(-28, -1.4), Vector2(84, -1.4), Color("7d6796"), 1.5)
			_ln(c, 4, 0, 14, 0, Color("ff6f91"), 6)
			_pg(c, _v([78, -5, 92, -7, 98, 8, 95, 26, 84, 43, 66, 54, 76, 38, 81, 22, 79, 6]), STEEL)
			c.draw_polyline(_v([96, 8, 93, 25, 83, 41, 68, 52]), Color(1.9, 0.6, 0.9), 2.5)
			c.draw_circle(Vector2(86, 0), 6, INK)
			c.draw_circle(Vector2(86, 0), 3.8, GOLD)
		"glove":
			glove(c, Vector2(10, 0))
		"flame":
			_pg(c, _v([-30, 4, -8, 4, -8, 20, -30, 20]), Color("d8483a"))
			c.draw_line(Vector2(-27, 8), Vector2(-11, 8), Color("ff9a86"), 3)
			_pg(c, _v([-14, -7, 26, -7, 26, 5, -14, 5]), Color("59627a"))
			_pg(c, _v([-2, 5, 6, 5, 4, 17, -5, 17]), WOOD_D)
			_ln(c, 26, -1, 44, -1, INK, 9)
			_ln(c, 26, -1, 44, -1, STEEL_D, 5.5)
			_pg(c, _v([42, -7, 54, -9, 54, 7, 42, 5]), GOLD)
			c.draw_circle(Vector2(57, -1), 4.5 + 1.5 * sin(t * 40.0), Color(2.6, 1.3, 0.4))
		"minigun":
			_pg(c, _v([-24, -8, 14, -10, 14, 9, -24, 7]), Color("59627a"))
			_pg(c, _v([-14, 7, 4, 8, 4, 22, -14, 22]), Color("6f8a52"))
			c.draw_line(Vector2(-22, -5), Vector2(12, -7), Color("a5b0c8"), 2)
			for i in 3:
				var y := sin(t * 9.0 + TAU * i / 3.0) * 5.5
				_ln(c, 14, y, 58, y, INK, 5.5)
				_ln(c, 14, y, 58, y, STEEL_D, 3.2)
			_pg(c, _v([44, -9, 50, -9, 50, 9, 44, 9]), GOLD, 2.0)
		"poison":
			flask(c, Vector2(12, 0), t)
		"katana":
			_pg(c, _v([12, -3.5, 40, -5.5, 70, -5, 93, 1, 70, 2, 40, 1.5, 12, 3.5]), STEEL)
			c.draw_polyline(_v([14, 1, 40, -1, 70, -0.5, 88, 0.8]), STEEL_D, 1.8)
			c.draw_polyline(_v([14, -2, 40, -4, 70, -3.5]), Color(1.5, 1.4, 1.5), 1.6)
			_ln(c, -16, 0, 8, 0, INK, 8.5)
			_ln(c, -15, 0, 8, 0, Color("b8324a"), 5)
			for i in 4:
				c.draw_line(Vector2(-14 + i * 6, -2.5), Vector2(-11 + i * 6, 2.5), Color("ffe7c2"), 1.8)
			_pg(c, _v([8, -9, 12, -9, 12, 9, 8, 9]), GOLD, 2.0)
		"pan":
			_ln(c, -14, 0, 28, 0, INK, 9)
			_ln(c, -13, 0, 28, 0, Color("b5443a"), 5.5)
			c.draw_circle(Vector2(48, 0), 23.5, INK)
			c.draw_circle(Vector2(48, 0), 20.5, Color("5b647a"))
			c.draw_circle(Vector2(48, 0), 16.5, Color("3c4457"))
			c.draw_arc(Vector2(48, 0), 18.5, -2.4, -0.9, 14, Color("aeb9d1"), 2.5)
		"guitar":
			_ln(c, -14, 0, 44, 0, INK, 10)
			_ln(c, -13, 0, 44, 0, WOOD, 6.5)
			for i in 6:
				c.draw_line(Vector2(-8 + i * 8, -3), Vector2(-8 + i * 8, 3), GOLD, 1.5)
			_pg(c, _v([-24, -6, -13, -5, -13, 5, -21, 8]), WOOD_D)
			_pg(c, _v([40, -12, 34, -24, 50, -20, 66, -19, 94, -29, 86, -8, 88, 10, 82, 22, 64, 17, 50, 19, 37, 23, 42, 10]), Color("e8358f"))
			c.draw_colored_polygon(_v([46, 4, 84, 4, 85, 10, 81, 18, 64, 13, 50, 15, 42, 18, 45, 9]), Color("b0206b"))
			_pg(c, _v([52, -8, 57, -8, 57, 8, 52, 8]), Color("fff1dc"), 1.5)
			_pg(c, _v([67, -8, 72, -8, 72, 8, 67, 8]), Color("fff1dc"), 1.5)
			for y: float in [-2.0, 0.5, 3.0]:
				c.draw_line(Vector2(-12, y * 0.7), Vector2(74, y), Color(1.4, 1.4, 1.5), 1.0)
		"fish":
			tuna(c, Vector2(42, 0), 1.0, t)
		"shuriken":
			shuriken(c, Vector2(12, 0), 0.3)
		"sniper":
			_pg(c, _v([-30, 3, -10, -5, 10, -6, 10, 5, -8, 6, -28, 15]), Color("5f7a45"))
			_pg(c, _v([6, -6, 38, -6, 38, 4, 6, 5]), Color("3c4457"))
			_ln(c, 38, -2, 72, -2, INK, 7)
			_ln(c, 38, -2, 72, -2, STEEL_D, 3.8)
			_pg(c, _v([68, -6, 78, -6, 78, 2, 68, 2]), Color("59627a"), 2.0)
			_pg(c, _v([4, -17, 28, -17, 31, -19, 31, -8, 28, -10, 4, -10]), Color("59627a"), 2.0)
			c.draw_circle(Vector2(31, -13.5), 3.0, Color(0.7, 1.9, 2.3))
			_pg(c, _v([14, 5, 22, 5, 20, 16, 13, 16]), Color("59627a"), 2.0)
		"trident":
			_ln(c, -40, 0, 80, 0, INK, 7.5)
			_ln(c, -40, 0, 80, 0, Color("3d7f9c"), 4.5)
			c.draw_line(Vector2(-38, -1.2), Vector2(78, -1.2), Color("8fd3ee"), 1.5)
			_ln(c, 0, 0, 12, 0, GOLD, 6)
			_pg(c, _v([76, -15, 84, -15, 84, -4, 92, -4, 92, 4, 84, 4, 84, 15, 76, 15]), GOLD, 2.0)
			for y: float in [-12.0, 0.0, 12.0]:
				_pg(c, _v([82, y - 3, 100 if y != 0.0 else 108, y - 3, 108 if y != 0.0 else 116, y, 100 if y != 0.0 else 108, y + 3, 82, y + 3]), STEEL, 2.0)
		"umbrella":
			c.draw_arc(Vector2(-10, 7), 7, -PI * 0.5, PI * 0.5, 10, INK, 7)
			c.draw_arc(Vector2(-10, 7), 7, -PI * 0.5, PI * 0.5, 10, WOOD, 4)
			_ln(c, -10, 0, 78, 0, INK, 5.5)
			_ln(c, -10, 0, 78, 0, Color("59627a"), 3)
			_pg(c, _v([14, -3, 22, -12, 66, -5, 78, 0, 66, 5, 22, 12, 14, 3]), Color("ff8cc6"))
			c.draw_colored_polygon(_v([18, 1, 70, 1, 64, 4.5, 22, 9.5]), Color("d9579b"))
			c.draw_line(Vector2(24, -8), Vector2(62, -3.5), Color("ffd3ea"), 2)
			for x: float in [30.0, 46.0]:
				c.draw_line(Vector2(x, -9), Vector2(x + 2, 9), Color("ffffff"), 2)
		"bubble":
			_pg(c, _v([-10, -8, 24, -9, 28, -4, 28, 4, 10, 6, 6, 18, -4, 18, -4, 6, -10, 5]), Color("5cc8ff"))
			c.draw_line(Vector2(-6, -5), Vector2(22, -6), Color("d8f5ff"), 2.5)
			_pg(c, _v([0, -24, 14, -24, 14, -9, 0, -9]), Color("ffb3e0"), 2.0)
			_pg(c, _v([3, -29, 11, -29, 11, -24, 3, -24]), GOLD, 2.0)
			c.draw_arc(Vector2(38, 0), 9, 0, TAU, 20, INK, 6)
			c.draw_arc(Vector2(38, 0), 9, 0, TAU, 20, GOLD, 3)
			c.draw_circle(Vector2(38, 0), 6.5 + sin(t * 6.0), Color(0.8, 1.3, 1.6, 0.45))
		"yoyo":
			c.draw_line(Vector2.ZERO, Vector2(10, 0), Color("f2ead6"), 1.6)
			yoyo(c, Vector2(14, 0), t)
		"magnet":
			c.draw_arc(Vector2(24, 0), 13, PI * 0.5, PI * 1.5, 14, INK, 12)
			c.draw_arc(Vector2(24, 0), 13, PI * 0.5, PI * 1.5, 14, Color("e8433f"), 7)
			for s: float in [-1.0, 1.0]:
				_ln(c, 24, 13 * s, 40, 13 * s, INK, 12)
				_ln(c, 24, 13 * s, 33, 13 * s, Color("e8433f"), 7)
				_ln(c, 34, 13 * s, 40, 13 * s, STEEL, 7)
		"clock":
			c.draw_line(Vector2(-6, 0), Vector2(10, 0), GOLD, 2.0)
			c.draw_circle(Vector2(23, 0), 14, INK)
			c.draw_circle(Vector2(23, 0), 12, GOLD)
			c.draw_circle(Vector2(23, 0), 9, Color("fffaf0"))
			c.draw_line(Vector2(23, 0), Vector2(23, 0) + Vector2.from_angle(t * 6.0) * 7, INK, 1.8)
			c.draw_line(Vector2(23, 0), Vector2(23, 0) + Vector2.from_angle(t * 0.5) * 5, INK, 2.4)
		"shield":
			var sh := PackedVector2Array()
			var sh2 := PackedVector2Array()
			for i in 20:
				var a := TAU * i / 20.0
				sh.append(Vector2(20 + cos(a) * 10, sin(a) * 28))
				sh2.append(Vector2(21 + cos(a) * 6, sin(a) * 18))
			_pg(c, sh, Color("4a78d8"), 3.0)
			c.draw_colored_polygon(sh2, Color("ffc94a"))
			c.draw_circle(Vector2(22, 0), 5, Color("e8433f"))
		"drill":
			_pg(c, _v([-14, -7, 12, -9, 12, 9, -14, 7]), Color("ffb13d"))
			_pg(c, _v([-4, 7, 4, 7, 2, 18, -5, 18]), Color("3c4457"), 2.0)
			_pg(c, _v([12, -12, 74, 0, 12, 12]), STEEL)
			for i in 5:
				var x := 16.0 + i * 12.0 + fposmod(t * 60.0, 12.0)
				if x < 68.0:
					var hh := 12.0 * (1.0 - (x - 12.0) / 62.0)
					c.draw_line(Vector2(x, -hh), Vector2(x + 5, hh), STEEL_D, 2.0)
		"fan":
			var fp := PackedVector2Array([Vector2.ZERO])
			for i in 9:
				fp.append(Vector2.from_angle(lerpf(-0.75, 0.75, i / 8.0)) * 44.0)
			_pg(c, fp, Color("e8433f"))
			for i in 9:
				c.draw_line(Vector2.ZERO, Vector2.from_angle(lerpf(-0.75, 0.75, i / 8.0)) * 42.0, Color("ffd9a0"), 1.6)
			c.draw_arc(Vector2.ZERO, 30, -0.7, 0.7, 12, Color("9ef0d0"), 5)
		"card":
			for i in 3:
				card(c, Vector2(16, 0) + Vector2.from_angle(-0.5 + i * 0.5) * 4, -0.4 + i * 0.4)
		"web":
			_pg(c, _v([-8, -8, 22, -8, 22, 8, -8, 8]), Color("3c4457"))
			c.draw_line(Vector2(-4, -4), Vector2(18, -4), Color("e8433f"), 2.5)
			_pg(c, _v([22, -4, 32, -3, 32, 3, 22, 4]), STEEL_D, 2.0)
			for k in 4:
				c.draw_line(Vector2(34, 0), Vector2(34, 0) + Vector2.from_angle(-0.9 + k * 0.6) * 7, Color.WHITE, 1.5)
		"megaphone":
			_pg(c, _v([-6, -5, 8, -5, 8, 5, -6, 5]), Color("3c4457"), 2.0)
			_pg(c, _v([10, 6, 16, 6, 14, 18, 8, 18]), Color("3c4457"), 2.0)
			_pg(c, _v([8, -6, 44, -19, 44, 19, 8, 6]), Color("ffd84a"))
			c.draw_colored_polygon(_v([10, 2, 43, 6, 43, 17, 10, 5]), Color("e0a82a"))
			_ln(c, 44, -19, 44, 19, Color("e8433f"), 4)
		"chicken":
			for s: float in [-3.0, 3.0]:
				c.draw_line(Vector2(-2, s), Vector2(14, s * 0.4), Color("f08a2c"), 3)
			var cb := PackedVector2Array()
			for i in 20:
				var a := TAU * i / 20.0
				cb.append(Vector2(36 + cos(a) * 22, sin(a) * 11))
			_pg(c, cb, Color("ffe066"))
			_pg(c, _v([28, -3, 40, -10, 44, 0]), Color("f5c84a"), 1.6)
			c.draw_circle(Vector2(60, -3), 10, INK)
			c.draw_circle(Vector2(60, -3), 8, Color("ffe066"))
			_pg(c, _v([66, -4, 76, -1, 66, 2]), Color("f08a2c"), 1.6)
			_pg(c, _v([54, -10, 57, -17, 60, -11, 63, -17, 66, -10]), Color("e8433f"), 1.6)
			c.draw_circle(Vector2(62, -5), 2, INK)
		"rod":
			_ln(c, -20, 0, 70, 0, INK, 6)
			_ln(c, -20, 0, 70, 0, WOOD, 3.5)
			_ln(c, -20, 0, 6, 0, Color("3c4457"), 5)
			c.draw_circle(Vector2(8, 8), 7, INK)
			c.draw_circle(Vector2(8, 8), 5, STEEL_D)
			c.draw_line(Vector2(70, 0), Vector2(74, 18), Color(1, 1, 1, 0.8), 1.4)
			c.draw_circle(Vector2(74, 22), 4.5, Color("e8433f"))
		"nunchaku":
			_ln(c, -4, 0, 28, 0, INK, 9)
			_ln(c, -4, 0, 28, 0, Color("e0a24a"), 5.5)
			var b2 := Vector2(28, 0) + Vector2.from_angle(0.5 * sin(t * 8.0)) * 7.0
			c.draw_line(Vector2(28, 0), b2, STEEL_D, 2.5)
			var e2 := b2 + Vector2.from_angle(0.6 * sin(t * 8.0) + 0.2) * 30.0
			_ln(c, b2.x, b2.y, e2.x, e2.y, INK, 9)
			_ln(c, b2.x, b2.y, e2.x, e2.y, Color("e0a24a"), 5.5)
		"gravity":
			_staff(c, Color("4b3a8a"))
			c.draw_circle(Vector2(68, 0), 13, INK)
			c.draw_circle(Vector2(68, 0), 11, Color("6a4fc8"))
			for k in 2:
				var y := fposmod(t * 30.0 + k * 10.0, 20.0) - 10.0
				_pg(c, _v([62, -y, 68, -y - 6, 74, -y]), Color(1.6, 1.3, 2.4), 0.0)
		"flute":
			_ln(c, -6, 0, 50, 0, INK, 8)
			_ln(c, -6, 0, 50, 0, Color("7fe0c0"), 5)
			for x: float in [14.0, 22.0, 30.0, 38.0]:
				c.draw_circle(Vector2(x, 0), 1.8, INK)
			_ln(c, 46, 0, 50, 0, GOLD, 6)
		"banana":
			banana(c, Vector2(12, 0), 0.0)
		"hat":
			tophat(c, Vector2(18, 0), 0.0)
			c.draw_circle(Vector2(36, -6 + sin(t * 4.0) * 2), 3, Color(2.0, 1.6, 2.4))
		"chainsaw":
			_pg(c, _v([-12, -10, 16, -10, 16, 10, -12, 10]), Color("ff8a3c"))
			_pg(c, _v([-6, -10, 6, -10, 4, -17, -4, -17]), Color("3c4457"), 2.0)
			_pg(c, _v([16, -7, 74, -7, 78, 0, 74, 7, 16, 7]), STEEL)
			for i in 8:
				var x := 18.0 + fposmod(i * 8.0 + t * 200.0, 58.0)
				c.draw_circle(Vector2(x, -7), 2, INK)
				c.draw_circle(Vector2(94.0 - x, 7), 2, INK)
		"vampire":
			_staff(c, Color("5a1a2e"))
			for s: float in [-1.0, 1.0]:
				_pg(c, _v([60, 0, 66, 18 * s, 58, 12 * s, 52, 20 * s]), Color("3c1c2c"), 2.0)
			c.draw_circle(Vector2(66, 0), 8.5, INK)
			c.draw_circle(Vector2(66, 0), 6.5, Color(2.0, 0.35, 0.5))
		"snowball":
			snowball(c, Vector2(10, 0), 13.0, t)
		"meteor":
			_staff(c, Color("5a3a2a"))
			for k in 3:
				var a := t * 4.0 + TAU * k / 3.0
				c.draw_circle(Vector2(68, 0) + Vector2.from_angle(a) * 15.0, 3.0, Color(2.4, 1.2, 0.3))
			rock(c, Vector2(68, 0), 11.0, t * 2.0)
		"water":
			_pg(c, _v([-10, -8, 26, -8, 30, -3, 30, 4, 10, 6, 6, 18, -4, 18, -4, 6, -10, 5]), Color("3f8ae0"))
			c.draw_line(Vector2(-6, -5), Vector2(24, -5), Color("a8d8ff"), 2.5)
			_pg(c, _v([0, -26, 18, -26, 18, -9, 0, -9]), Color(0.55, 0.85, 1.25, 0.85), 2.0)
			c.draw_line(Vector2(3, -14 + sin(t * 6.0) * 2), Vector2(15, -14 + sin(t * 6.0 + 1.0) * 2), Color.WHITE, 1.5)
			_ln(c, 30, 0, 48, 0, INK, 7)
			_ln(c, 30, 0, 48, 0, Color("ffd84a"), 4)
		"firework":
			_pg(c, _v([-24, -9, 40, -9, 40, 9, -24, 9]), Color("7a3fc0"))
			for i in 4:
				c.draw_line(Vector2(-16 + i * 14, -9), Vector2(-10 + i * 14, 9), Color("ffd84a"), 3)
			_pg(c, _v([-2, 9, 6, 9, 4, 20, -5, 20]), Color("3c4457"), 2.0)
			_pg(c, _v([40, -12, 56, -12, 56, 12, 40, 12]), Color("e8433f"))
			firework_shell(c, Vector2(58, 0), 0.0, t)
		"pickaxe":
			_ln(c, -14, 0, 70, 0, INK, 8)
			_ln(c, -13, 0, 70, 0, WOOD, 5)
			c.draw_line(Vector2(-10, -1.4), Vector2(66, -1.4), Color("c58a55"), 1.5)
			_ln(c, -14, 0, 0, 0, Color("3c4457"), 6)
			_pg(c, _v([62, -8, 72, -8, 72, 8, 62, 8]), STEEL_D, 2.0)
			_pg(c, _v([64, -8, 74, -8, 80, -26, 90, -42, 76, -30, 70, -14]), STEEL)
			_pg(c, _v([64, 8, 70, 14, 76, 30, 90, 42, 80, 26, 74, 8]), STEEL)
			c.draw_line(Vector2(72, -12), Vector2(84, -34), Color(1.5, 1.5, 1.6), 1.6)


## at이 몸통 가운데, 머리는 +x 쪽
static func tuna(c: CanvasItem, at: Vector2, s: float, t: float) -> void:
	var wag := sin(t * 14.0) * 3.0
	var mk := func(a: Array) -> PackedVector2Array:
		var p := _v(a)
		for i in p.size():
			p[i] = at + p[i] * s
		return p
	var edge := maxf(1.6, 2.5 * s)
	_pg(c, mk.call([-32, -3, -52, -17 + wag, -46, wag, -52, 17 + wag, -32, 3]), Color("3f6fae"), edge)
	_pg(c, mk.call([-4, -14, 6, -26, 16, -14]), Color("ffc94a"), edge)
	_pg(c, mk.call([-34, -4, -16, -13, 8, -17, 30, -13, 44, -3, 45, 3, 30, 12, 8, 16, -16, 12, -34, 4]), Color("4d86c9"), edge)
	c.draw_colored_polygon(mk.call([-31, 2, 42, 2, 29, 10, 8, 14, -16, 10]), Color("dfeaf5"))
	c.draw_polyline(mk.call([20, -11, 16, 0, 20, 9]), INK, maxf(1.2, 2.0 * s))
	c.draw_circle(at + Vector2(31, -4) * s, 4.4 * s, Color.WHITE)
	c.draw_circle(at + Vector2(32, -4) * s, 2.3 * s, INK)


static func shuriken(c: CanvasItem, at: Vector2, rot: float) -> void:
	var p := PackedVector2Array()
	for i in 8:
		p.append(at + Vector2.from_angle(rot + TAU * i / 8.0) * (16.0 if i % 2 == 0 else 6.0))
	_pg(c, p, STEEL, 2.2)
	c.draw_circle(at, 3.4, INK)


static func bubble(c: CanvasItem, at: Vector2, r: float, t: float) -> void:
	var k := r * (1.0 + 0.05 * sin(t * 9.0 + at.x * 0.02))
	c.draw_circle(at, k, Color(0.6, 0.9, 1.15, 0.28))
	c.draw_arc(at, k, 0, TAU, 32, Color(0.9, 1.4, 1.7, 0.95), maxf(1.8, r * 0.09))
	c.draw_arc(at, k * 0.8, 0.3, 1.5, 12, Color(1.5, 0.8, 1.4, 0.7), maxf(1.5, r * 0.08))
	c.draw_circle(at + Vector2(-0.38, -0.4) * k, k * 0.17, Color(1.6, 1.6, 1.6, 0.95))


static func yoyo(c: CanvasItem, at: Vector2, t: float) -> void:
	c.draw_circle(at, 11.5, INK)
	c.draw_circle(at, 9.5, Color("ff5d6c"))
	c.draw_arc(at, 6, t * 12.0, t * 12.0 + 4.0, 10, Color.WHITE, 2.5)
	c.draw_circle(at, 2.5, INK)


static func banana(c: CanvasItem, at: Vector2, rot: float, flat := 1.0) -> void:
	var p := PackedVector2Array()
	for i in 9:
		p.append(Vector2.from_angle(lerpf(0.3, PI - 0.3, i / 8.0)) * Vector2(16, 16 * flat))
	for i in 9:
		p.append(Vector2.from_angle(lerpf(PI - 0.3, 0.3, i / 8.0)) * Vector2(10, 9 * flat) + Vector2(0, 3 * flat))
	for i in p.size():
		p[i] = at + p[i].rotated(rot)
	_pg(c, p, Color("ffe14a"), 2.0)
	c.draw_circle(at + Vector2(-15, 4 * flat).rotated(rot), 2.5, Color("5a4020"))


static func tophat(c: CanvasItem, at: Vector2, rot: float) -> void:
	var r := Vector2.from_angle(rot)
	var u := r.orthogonal()
	var q := func(x: float, y: float) -> Vector2: return at + r * x + u * y
	_pg(c, PackedVector2Array([q.call(-8, -22), q.call(-3, -22), q.call(-3, 22), q.call(-8, 22)]), Color("2a2438"), 2.0)
	_pg(c, PackedVector2Array([q.call(-3, -14), q.call(22, -13), q.call(22, 13), q.call(-3, 14)]), Color("2a2438"), 2.0)
	c.draw_colored_polygon(PackedVector2Array([q.call(1, -14), q.call(7, -14), q.call(7, 14), q.call(1, 14)]), Color("e8433f"))


static func bunny(c: CanvasItem, at: Vector2, t: float) -> void:
	for s: float in [-1.0, 1.0]:
		var e := PackedVector2Array()
		for i in 10:
			var a := TAU * i / 10.0
			e.append(at + Vector2(s * 6 + cos(a) * 4, -18 + sin(a) * 11).rotated(s * 0.15 + sin(t * 10.0) * 0.08))
		_pg(c, e, Color("fff6fb"), 2.0)
	c.draw_circle(at, 12, INK)
	c.draw_circle(at, 10, Color("fff6fb"))
	c.draw_circle(at + Vector2(-4, -2), 1.8, INK)
	c.draw_circle(at + Vector2(4, -2), 1.8, INK)
	c.draw_circle(at + Vector2(0, 2), 2, Color("ff8ab8"))


## 수리검 쓰는 사람의 왼손 단검 (손잡이가 원점, +x가 칼끝)
static func dagger(c: CanvasItem) -> void:
	_ln(c, -6, 0, 6, 0, INK, 7)
	_ln(c, -6, 0, 6, 0, Color("3c4457"), 4)
	_ln(c, 7, -7, 7, 7, INK, 5)
	_ln(c, 7, -7, 7, 7, GOLD, 2.5)
	_pg(c, _v([9, -4, 34, -3, 42, 0, 34, 3, 9, 4]), STEEL, 2.0)
	c.draw_line(Vector2(11, -1), Vector2(36, -0.5), Color("f4f8ff"), 1.4)


static func gear(c: CanvasItem, at: Vector2, rot: float) -> void:
	var p := PackedVector2Array()
	for i in 16:
		p.append(at + Vector2.from_angle(rot + TAU * i / 16.0) * (11.0 if i % 2 == 0 else 8.0))
	_pg(c, p, Color("e0b04a"), 2.0)
	c.draw_circle(at, 3.5, INK)


static func card(c: CanvasItem, at: Vector2, rot: float, back := Color("fffaf0")) -> void:
	var r := Vector2.from_angle(rot)
	var u := r.orthogonal()
	_pg(c, PackedVector2Array([at - r * 9 - u * 13, at + r * 9 - u * 13, at + r * 9 + u * 13, at - r * 9 + u * 13]), back, 2.0)
	c.draw_circle(at, 4.5, Color("e8433f") if back == Color("fffaf0") else Color("fffaf0"))


## 거미줄 무늬 (r 반지름)
static func web(c: CanvasItem, at: Vector2, r: float, a := 1.0) -> void:
	var col := Color(1.0, 1.0, 1.0, 0.85 * a)
	for i in 8:
		c.draw_line(at, at + Vector2.from_angle(TAU * i / 8.0) * r, col, 1.6)
	for k in 3:
		var p := PackedVector2Array()
		for i in 9:
			p.append(at + Vector2.from_angle(TAU * i / 8.0) * r * (0.35 + k * 0.3))
		c.draw_polyline(p, col, 1.4)


static func glove(c: CanvasItem, at: Vector2) -> void:
	_pg(c, PackedVector2Array([at + Vector2(-14, -9), at + Vector2(-4, -9), at + Vector2(-4, 9), at + Vector2(-14, 9)]), Color("fff1dc"))
	c.draw_circle(at + Vector2(6, 0), 15.5, INK)
	c.draw_circle(at + Vector2(6, 0), 13, Color("e8433f"))
	c.draw_circle(at + Vector2(1, 8), 7.5, INK)
	c.draw_circle(at + Vector2(1, 8), 5.2, Color("c22f38"))
	c.draw_circle(at + Vector2(9, -5), 4, Color("ff9a8a"))


static func flask(c: CanvasItem, at: Vector2, t: float) -> void:
	_pg(c, PackedVector2Array([at + Vector2(-4, -20), at + Vector2(4, -20), at + Vector2(4, -8), at + Vector2(-4, -8)]), Color("d9f2e4"), 2.0)
	_ln(c, at.x - 3, at.y - 21, at.x + 3, at.y - 21, WOOD, 6)
	c.draw_circle(at, 14, INK)
	c.draw_circle(at, 11.5, Color("d9f2e4"))
	c.draw_circle(at + Vector2(0, 1.5), 9.5, Color(0.6, 1.4, 0.25))
	c.draw_circle(at + Vector2(3, 2 + 3 * sin(t * 5.0)), 2.2, Color(0.95, 1.7, 0.6))
	c.draw_circle(at + Vector2(-5, -4), 2.6, Color.WHITE)


static func _staff(c: CanvasItem, col: Color) -> void:
	_ln(c, -28, 0, 54, 0, INK, 8)
	_ln(c, -28, 0, 54, 0, col, 5)
	c.draw_line(Vector2(-26, -1.4), Vector2(52, -1.4), col.lightened(0.35), 1.5)
	_ln(c, 48, 0, 54, 0, GOLD, 7)


static func arrow(c: CanvasItem, at: Vector2) -> void:
	c.draw_line(at, at + Vector2(44, 0), INK, 4.5)
	c.draw_line(at, at + Vector2(44, 0), Color("e8cf9a"), 2.2)
	_pg(c, PackedVector2Array([at + Vector2(42, -5), at + Vector2(55, 0), at + Vector2(42, 5)]), STEEL, 1.8)
	c.draw_colored_polygon(PackedVector2Array([at, at + Vector2(-6, -6), at + Vector2(6, -6), at + Vector2(12, 0), at + Vector2(6, 6), at + Vector2(-6, 6)]), Color("e8433f"))


static func bomb(c: CanvasItem, at: Vector2, t: float) -> void:
	c.draw_circle(at, 14, INK)
	c.draw_circle(at, 11.5, Color("3b4058"))
	c.draw_circle(at + Vector2(-4, -4), 3.5, Color("8f98b8"))
	c.draw_line(at + Vector2(7, -9), at + Vector2(13, -17), Color("d9c08a"), 3)
	c.draw_circle(at + Vector2(13, -18), 3.5 + 1.5 * sin(t * 45.0), Color(3.0, 1.7, 0.5))


static func hook_head(c: CanvasItem, at: Vector2) -> void:
	_ln(c, at.x - 4, at.y, at.x + 10, at.y, INK, 6)
	_ln(c, at.x - 4, at.y, at.x + 10, at.y, STEEL, 3.2)
	for s: float in [-1.0, 1.0]:
		var p := PackedVector2Array([at + Vector2(10, 0), at + Vector2(14, 10 * s), at + Vector2(4, 15 * s), at + Vector2(-3, 11 * s)])
		c.draw_polyline(p, INK, 6)
		c.draw_polyline(p, STEEL, 3.2)


static func snowball(c: CanvasItem, at: Vector2, r: float, rot: float) -> void:
	c.draw_circle(at, r + 2.5, INK)
	c.draw_circle(at, r, Color("f4fbff"))
	c.draw_circle(at + Vector2(r * 0.15, r * 0.2), r * 0.75, Color("d4ecfa"))
	c.draw_circle(at + Vector2(-r * 0.35, -r * 0.35), r * 0.3, Color.WHITE)
	for k in 3:
		var q := at + Vector2.from_angle(rot + TAU * k / 3.0) * r * 0.55
		c.draw_circle(q, maxf(1.2, r * 0.1), Color("a8cde6"))


static func rock(c: CanvasItem, at: Vector2, r: float, rot: float) -> void:
	var p := PackedVector2Array()
	for i in 9:
		p.append(at + Vector2.from_angle(rot + TAU * i / 9.0) * r * (1.0 if i % 2 == 0 else 0.82))
	_pg(c, p, Color("7a4a3a"), maxf(1.6, r * 0.12))
	c.draw_circle(at + Vector2(-r * 0.25, -r * 0.2), r * 0.3, Color("a86a4a"))
	c.draw_circle(at + Vector2(r * 0.3, r * 0.25), r * 0.22, Color(2.2, 0.9, 0.25))


static func firework_shell(c: CanvasItem, at: Vector2, rot: float, t: float) -> void:
	var r := Vector2.from_angle(rot)
	var u := r.orthogonal()
	_pg(c, PackedVector2Array([at - r * 4 - u * 6, at + r * 10 - u * 6, at + r * 18, at + r * 10 + u * 6, at - r * 4 + u * 6]), Color("ffd84a"), 2.0)
	c.draw_line(at + r * 4 - u * 6, at + r * 4 + u * 6, Color("e8433f"), 3)
	c.draw_circle(at - r * 6, 2.5 + sin(t * 40.0), Color(2.6, 1.6, 0.5))


static func boomerang(c: CanvasItem, at: Vector2, rot: float) -> void:
	var p := _v([-16, -20, -9, -22, 14, -5, 18, 0, 14, 5, -9, 22, -16, 20, -2, 0])
	for i in p.size():
		p[i] = p[i].rotated(rot) + at
	_pg(c, p, Color("ff7fb8"))
	c.draw_line(at + Vector2(-9, -17).rotated(rot), at + Vector2(0, -10).rotated(rot), Color.WHITE, 4)
	c.draw_line(at + Vector2(-9, 17).rotated(rot), at + Vector2(0, 10).rotated(rot), Color.WHITE, 4)
