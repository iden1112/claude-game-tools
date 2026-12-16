# 스틱맨 랜덤 결투

Godot 4.8로 만든 2D 물리 스틱맨 결투 게임입니다. 라운드마다 무기가 랜덤으로 바뀝니다(메뉴에서 경기당 한 번으로 바꿀 수 있음).

- 무기 16종, 무기마다 다른 필살기
- 맵 5종: 아침 들판, 화산 분화구, 오로라 빙하, 우주 정거장, 노을 옥상
- 혼자 하기(컴퓨터 난이도 3단계), 한 키보드로 둘이 하기

## 실행

1. [Godot 4.8](https://godotengine.org/download) 이상을 받습니다.
2. `project.godot`를 불러온 뒤 F5를 누릅니다.

## 조작

| | 이동·점프 | 공격 | 필살기 |
|---|---|---|---|
| 혼자 하기 | WASD, 방향키, 스페이스 | 마우스 왼쪽 / F | 마우스 오른쪽 / G |
| 1P | WASD | F | G |
| 2P | 방향키 | K | L |

Esc 멈춤, F11 전체 화면, M 소리

## 조절

- `scripts/fighter.gd` 맨 위: 걷는 속도, 점프, 피해량, 밀려나는 힘
- `scripts/weapons.gd`: 무기별 수치
- `scripts/arena.gd`: 맵과 발판 배치

AI끼리 대전시켜 무기별 승률을 볼 수 있습니다.

```
godot --headless --path . -- --selftest
```

## 글꼴

Jua (SIL Open Font License 1.1, `fonts/OFL.txt`)
