# Premiere 작업 흐름과 미디어 엔진 분석

| 분석 대상 | 도구와 입력 | 확인한 동작 | 컷라인에 적용한 범위 |
|---|---|---|---|
| Adobe Premiere UXP 공식 예제 | REA 6.8.0으로 premiere-api의 TypeScript 3개 파일을 정적 분석 | sourceMonitor.ts의 열기·재생·위치 지정, sequenceEditor.ts의 삽입·삭제·razor, export.ts의 시퀀스·프레임 출력 | 로컬 소스 모니터, 시퀀스 삽입·삭제, 재생 위치 분할, MP4 출력 |
| Ubuntu 네이티브 FFmpeg 실행 파일 | REA inspect의 Ghidra 12.1.4 공급자와 별도 headless 심볼 목록 | av_read_frame, avcodec_send_packet, avfilter_graph_config, av_interleaved_write_frame 참조 | 브라우저 인코더에서 입력 스트림 선택, 필터, H.264/AAC 인코딩, MP4 결합을 별도로 실행 검증 |

[공식 예제 리비전](https://github.com/AdobeDocs/uxp-premiere-pro-samples/tree/a6172f151f84b54e1dcd4facef7f85ab5d50d490/sample-panels/premiere-api/src)에서 선택한 3개 파일은 총 19,693바이트입니다. REA는 AST 노드 1,718개, findings 51개, 파싱 실패 0개를 기록했습니다. 발견 수는 기능 수와 다릅니다. 호스트 내부 코드와 나머지 파일 36개는 이 호출의 입력에서 제외됐습니다.

네이티브 대상은 x86-64 ELF이며 SHA-256은 `ed16af623947494a72e284b6eb8ff225f2da22b38b5d5069c2fd4b4ba3384e41`입니다. 프로시저 1,417개, 문자열 1,575개, 세그먼트 33개를 식별했습니다. 심볼 목록은 입력·필터·출력 경계가 실행 파일에서 참조된다는 근거입니다. Premiere 본체나 배포한 WebAssembly의 내부 함수 수로 해석할 수 없습니다.

## 재현

```sh
rea analyze-javascript-application premiere-api --source-path src/sequenceEditor.ts --source-path src/export.ts --source-path src/sourceMonitor.ts --format json
rea inspect /usr/bin/ffmpeg --provider ghidra --format json
```

- [REA 전체 소스 증거](panel-full.json), [요약](panel-summary.json)
- [네이티브 REA 증거](ffmpeg.rea.json), [Ghidra 함수 목록](ffmpeg-symbols.tsv), [목록 추출 스크립트](ModelInventory.java)
- 기능 검증에는 1초짜리 유음 빨간 영상과 무음 파란 영상을 사용했습니다. 첫 영상을 0.5초로 트림하고 연결했습니다. 브라우저에서 내려받은 파일을 ffprobe로 읽어 H.264 960×540 30fps, AAC, 컨테이너 길이 1.521333초를 확인했습니다. 측정값에는 인코더와 컨테이너의 시간 단위 차이가 포함됩니다.

프리미어의 멀티트랙 겹침·멀티캠·키프레임 자동화·PRPROJ 왕복은 이 구현의 검증 항목에 포함되지 않습니다.
