# 자료 다시 만들기

`data/gyodokmun.json`은 아래 순서로 만듭니다. (2026-12-06 작성)

```bash
cd tools
python3 fetch_source.py 1 137     # bibletoppt.com 편별 페이지 → raw/001.html …
python3 parse_source.py           # raw/ → raw_parsed.json (제목·성구·줄별 굵기)
python3 build_data.py             # raw_parsed.json → ../data/gyodokmun.json
```

- `fetch_source.py`: `https://bibletoppt.com/responsive-reading/new/txt/NNN` 을 0.6초 간격으로 받아 둡니다.
- `parse_source.py`: 본문 `<p>`의 굵기(`font-bold`)를 회중, `(다같이)`로 시작하는 줄을 다같이, 나머지를 인도자로 나눕니다.
- `build_data.py`: 절기·주제 분류를 붙여 앱이 읽는 JSON으로 저장합니다.
- 검증: `dsn.or.kr`의 21세기 새찬송가 교독문 전문과 줄 단위로 대조했습니다(1,531줄 모두 일치).
