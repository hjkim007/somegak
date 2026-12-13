/* ============================================================
   썸각 — 사주×MBTI 썸·속마음 판독기
   Vanilla JS · no build · 모든 계산은 브라우저 안에서
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     0. 베타 모드 — 오픈 베타 동안 전체 리포트 무료 공개
     --------------------------------------------------------- */
  const BETA_FREE_MODE = true;   // false 로 바꾸면 유료 잠금·결제 바가 그대로 다시 켜져요

  /* ---------------------------------------------------------
     0-1. 결제 설정 — 실제 판매 전 여기만 고치면 됩니다
     --------------------------------------------------------- */
  const PAYMENT_CONFIG = {
    price: 3900,
    priceLabel: '3,900원',
    demoMode: true,                       // 실제 판매 시작 전 false 로 바꾸면 데모 코드 안내가 사라져요
    bank: {
      name: '○○은행',
      account: '000-0000-0000',
      holder: '○○○'
    },
    transferLink: '',                     // 카카오페이·토스 송금 링크 (없으면 버튼이 숨겨져요)
    supportNote: '입금 후 영업시간(평일 10:00~18:00) 내에 열람 코드를 보내드려요.',
    unlockCodes: ['LOVE3900']             // 테스트용 데모 코드. 실제 판매 시 코드를 추가/교체하세요.
  };
  const STORAGE_KEY = 'ssumgak_unlocked_v1';

  /* ---------------------------------------------------------
     1. 사주 기본 데이터
     --------------------------------------------------------- */
  const STEMS = [
    { han: '甲', ko: '갑', el: '목', yang: 1, img: '큰 나무',   trait: '곧고 직진하는' },
    { han: '乙', ko: '을', el: '목', yang: 0, img: '덩굴',      trait: '유연하고 섬세한' },
    { han: '丙', ko: '병', el: '화', yang: 1, img: '태양',      trait: '밝고 표현이 큰' },
    { han: '丁', ko: '정', el: '화', yang: 0, img: '촛불',      trait: '은근하고 집중하는' },
    { han: '戊', ko: '무', el: '토', yang: 1, img: '산',        trait: '묵직하고 안정된' },
    { han: '己', ko: '기', el: '토', yang: 0, img: '밭',        trait: '현실적이고 챙기는' },
    { han: '庚', ko: '경', el: '금', yang: 1, img: '칼',        trait: '결단 빠르고 직설적인' },
    { han: '辛', ko: '신', el: '금', yang: 0, img: '보석',      trait: '기준 높고 예민한' },
    { han: '壬', ko: '임', el: '수', yang: 1, img: '바다',      trait: '넓고 자유로운' },
    { han: '癸', ko: '계', el: '수', yang: 0, img: '이슬비',    trait: '직감 빠르고 스며드는' }
  ];
  const BRANCHES = [
    { han: '子', ko: '자', el: '수', animal: '쥐' },
    { han: '丑', ko: '축', el: '토', animal: '소' },
    { han: '寅', ko: '인', el: '목', animal: '호랑이' },
    { han: '卯', ko: '묘', el: '목', animal: '토끼' },
    { han: '辰', ko: '진', el: '토', animal: '용' },
    { han: '巳', ko: '사', el: '화', animal: '뱀' },
    { han: '午', ko: '오', el: '화', animal: '말' },
    { han: '未', ko: '미', el: '토', animal: '양' },
    { han: '申', ko: '신', el: '금', animal: '원숭이' },
    { han: '酉', ko: '유', el: '금', animal: '닭' },
    { han: '戌', ko: '술', el: '토', animal: '개' },
    { han: '亥', ko: '해', el: '수', animal: '돼지' }
  ];
  const ELS = ['목', '화', '토', '금', '수'];
  const GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };  // 내가 생하는
  const CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };  // 내가 극하는

  const ELEMENT_LOVE = {
    목: '관계가 자라나는 걸 좋아하고 표현이 자연스러운 편이에요. 대신 구속당하면 빠르게 시들어요.',
    화: '호감을 숨기지 못해요. 좋으면 티가 나고, 식으면 온도가 확 떨어지는 타입이에요.',
    토: '천천히 쌓아가는 쪽이에요. 말보다 꾸준함으로 마음을 보여줘요.',
    금: '기준이 뚜렷하고 표현이 정확해요. 선을 긋는 듯한 말투는 마음이 없어서가 아니라 머릿속이 정리된 상태라서예요.',
    수: '속을 잘 안 보여주고 상대가 먼저 다가오길 기다려요. 대신 한번 깊어지면 오래가요.'
  };
  const ELEMENT_AVOID = {
    목: '구속하는 말("왜 답장이 없어?")',
    화: '무반응·식은 리액션',
    토: '즉흥적인 일정 변경',
    금: '카톡 폭탄·재촉',
    수: '속마음 캐묻기·확답 요구'
  };

  const SIPSUNG = {
    비견: { rel: '동지형', tone: 2, initiative: 4,
      head: '편하고 통하는 사이',
      body: '상대는 나를 "같은 편"으로 봐요. 어색함이 없고 말이 잘 통하지만, 그 편안함이 설렘을 덮을 수 있어요. 관계를 바꾸려면 "친구" 프레임을 한 번 깨야 해요.' },
    겁재: { rel: '경쟁형', tone: 0, initiative: 3,
      head: '끌리지만 주도권이 오가는 사이',
      body: '상대도 나를 의식하고 있어요. 다만 서로 한 발씩 물러서며 눈치를 봐요. 한쪽이 먼저 밀면 다른 쪽이 받아주는 구도예요.' },
    식신: { rel: '편안한 매력형', tone: 5, initiative: 2,
      head: '상대가 나한테 마음을 놓는 사이',
      body: '상대는 나와 있으면 편하다고 느껴요. 이 편안함은 호감의 씨앗이지만, 그대로 두면 "좋은 사람"에서 멈춰요. 약간의 긴장을 섞어야 해요.' },
    상관: { rel: '자극형', tone: 6, initiative: 0,
      head: '재밌는데 말이 셀 수 있는 사이',
      body: '상대는 나한테 자극을 느껴요. 대화가 즐겁고 웃긴데, 한 번씩 선을 넘는 말에 상대가 조용해져요. 그 조용함이 신호예요.' },
    편재: { rel: '챙김형', tone: 4, initiative: 7,
      head: '내가 먼저 챙기고 싶은 사이',
      body: '상대는 나에게 "내 사람" 냄새를 풍겨요. 내가 챙기고 싶고 손에 넣고 싶은 마음이 강해지는 배열이에요. 상대도 그걸 느껴요.' },
    정재: { rel: '안정 애정형', tone: 5, initiative: 6,
      head: '현실적으로 잘 맞는 사이',
      body: '상대는 나를 안정적인 사람으로 봐요. 설렘보다 신뢰가 먼저 쌓이는 배열이라, 한번 마음을 열면 오래가요.' },
    편관: { rel: '긴장형', tone: 3, initiative: 1,
      head: '당길수록 가까워지는 사이',
      body: '상대는 나를 긴장시키는 존재예요. 밀당이 아니라 진짜로 눈치가 보이는 사이. 이 긴장은 끌림의 다른 이름이에요.' },
    정관: { rel: '든든함형', tone: 5, initiative: 2,
      head: '존경이 애정으로 바뀌는 사이',
      body: '상대는 나를 "제대로 된 사람"으로 봐요. 잘 보이고 싶고, 상대도 나를 책임 있는 사람으로 봐요. 시간이 걸리지만 한번 서면 단단해요.' },
    편인: { rel: '묘한 이해자형', tone: 3, initiative: 0,
      head: '묘하게 끌리는데 설명이 안 되는 사이',
      body: '상대는 나를 "왠지 모르게 신경 쓰이는 사람"으로 봐요. 대화가 깊어지는데 관계 정의는 흐릿해요. 그 흐릿함을 즐기면 오래 끌려요.' },
    정인: { rel: '포근함형', tone: 6, initiative: 5,
      head: '서로가 서로의 안식처인 사이',
      body: '상대는 나한테서 안심을 느껴요. 챙겨주고 이해받는 관계라 애정이 깊어지기 쉬워요. 다만 엄마/아들 구도로 굳지 않게 조심해요.' }
  };

  /* ---------------------------------------------------------
     2. MBTI 데이터
     --------------------------------------------------------- */
  const MBTI_TYPES = {
    ISTJ: { nick: '청렴한 원칙주의자',
      signal: '약속을 정확히 지키고, 내가 말한 사소한 것까지 기억해요. 표현은 없지만 행동이 정확해지는 게 신호예요.',
      cool: '호감과 무관하게 말투가 무뚝뚝해요. 감정보다 사실로 말해서 선을 긋는 것처럼 들려요.',
      contact: '용건이 있을 때만 연락하지만, 답은 정확하게 해요.',
      avoid: '밀당·눈치 테스트로 답장 시간 재기',
      line: '"이번 주에 시간 되면 30분만 보자. 네 일정 맞춰서 알려줘."' },
    ISFJ: { nick: '조용한 수호자',
      signal: '내가 좋아하는 걸 기억하고 조용히 챙겨줘요. 티 안 나게 하는 게 특징이에요.',
      cool: '거절을 잘 못 해서 애매하게 남겨둬요. 호감과 배려가 섞여 보여서 헷갈리는 타입이에요.',
      contact: '답장은 늘 하지만 먼저 트는 일은 드물어요.',
      avoid: '고마움을 당연하게 여기기, 갑작스러운 큰 부탁',
      line: '"지난번에 네가 챙겨준 거 진짜 좋았어. 이번엔 내가 커피 사고 싶어."' },
    INFJ: { nick: '다정한 예언자',
      signal: '평소에 안 하던 개인적인 질문을 해요. 내 이야기를 오래 기억하고, 사람들 앞에서 나를 챙겨요.',
      cool: '실망하면 조용히 문을 닫아요. 싸우지 않고 말수가 줄어드는 게 위험 신호예요.',
      contact: '생각이 정리되면 길게, 아니면 잠수. 텀이 들쭉날쭉해요.',
      avoid: '가벼운 사람 취급, 다른 사람과 비교하는 말',
      line: '"너랑 얘기하면 내 생각이 정리되는 느낌이야. 요즘 어떻게 지내?"' },
    INTJ: { nick: '혼자만의 설계자',
      signal: '자기 시간을 내서 만나주고, 미래 이야기를 슬쩍 꺼내요. 계획에 나를 넣는 게 최고의 신호예요.',
      cool: '관심이 없으면 시간을 아예 안 써요. 애매한 밀당을 하지 않는 타입이에요.',
      contact: '용건 중심. 답장은 늦어도 성실하게 해요.',
      avoid: '감정 추궁, 즉흥적인 약속 변경',
      line: '"네 생각이 궁금해서. 이거 어떻게 보는지 한 번 들어볼래?"' },
    ISTP: { nick: '과묵한 해결사',
      signal: '말보다 행동이에요. 필요한 걸 먼저 해주고, 옆에 오래 있어요.',
      cool: '구속하려 하면 순간 사라져요. 연락이 뜸한 게 마음이 식은 건 아닐 수 있어요.',
      contact: '짧게, 필요한 말만. 원래 답장 텀이 길어요.',
      avoid: '연락 강요, 감정 분석해서 들이밀기',
      line: '"이거 네가 좋아할 것 같아서. 시간 될 때 같이 해볼래?"' },
    ISFP: { nick: '감성 충전러',
      signal: '취향을 공유하고, 같이 있는 시간에 온전히 집중해요.',
      cool: '상처받으면 말없이 물러나요. 그 조용함을 무관심으로 오해하기 쉬워요.',
      contact: '감정이 올라오면 연락하고, 아니면 조용해요.',
      avoid: '평가·지적, 남과 비교',
      line: '"이 노래 들으니까 네 생각 났어. 한번 들어봐."' },
    INFP: { nick: '마음의 시인',
      signal: '자기 세계를 보여줘요. 좋아하는 것, 요즘 드는 생각을 말해주는 게 큰 신호예요.',
      cool: '확신이 없으면 상상 속에서만 좋아해요. 겉으로는 아무 일 없는 것처럼 보여요.',
      contact: '생각이 많아져서 답장이 늦어지고, 미안하다고 해요.',
      avoid: '"그런 게 무슨 의미 있냐"는 현실적 압박',
      line: '"네가 좋아하는 거 더 얘기해줘. 나는 듣는 게 좋아."' },
    INTP: { nick: '생각 많은 관찰자',
      signal: '관심 있는 주제로 갑자기 길게 말해요. 서툰 농담을 시도하는 것도 신호예요.',
      cool: '호감 표현을 몰라서 무관심처럼 보여요. 속으로는 계속 분석하고 있어요.',
      contact: '흥미가 생기면 새벽에도 답장해요.',
      avoid: '감정 캐묻기, 과한 애정 표현 요구',
      line: '"이거 왜 그런지 너는 어떻게 생각해? 의견이 궁금해."' },
    ESTP: { nick: '즉흥 스릴러',
      signal: '바로 약속을 잡고 장난을 많이 쳐요. 지금 이 순간에 나를 넣는 게 신호예요.',
      cool: '재미가 없어지면 텀이 길어져요. 티가 확 나는 타입이에요.',
      contact: '지금 당장 스타일. 답장이 빨라요.',
      avoid: '무거운 관계 정의 요구, 계획만 세우기',
      line: '"오늘 저녁 갑자기 시간 돼? 한 시간만."' },
    ESFP: { nick: '분위기 메이커',
      signal: '같이 있으면 텐션을 올려주고, 스킨십과 장난이 늘어요.',
      cool: '싫증이 나면 답장이 짧아지고 이모티콘이 사라져요.',
      contact: '감정 그대로. 답장이 빠르고 이모티콘이 많아요.',
      avoid: '지루한 잔소리, 감정 평가',
      line: '"너랑 있으면 웃겨서 좋아. 다음 주에 또 보자."' },
    ENFP: { nick: '아이디어 폭주러',
      signal: '하루에도 몇 번씩 생각난다며 연락해요. 미래를 상상한 이야기를 꺼내요.',
      cool: '상상이 식으면 갑자기 조용해져요. 시작도 끝도 갑작스러운 타입이에요.',
      contact: '새벽 벽톡, 갑자기 보내는 링크가 특징이에요.',
      avoid: '재촉·확정 강요, 감정 무시',
      line: '"너 생각하다가 이거 찾았어. 같이 가볼래?"' },
    ENTP: { nick: '토론가',
      signal: '놀리고 티키타카하고, 일부러 도발해요. 관심 없는 사람에겐 논쟁도 안 해요.',
      cool: '관심이 식으면 반응 자체가 없어요.',
      contact: '재밌는 게 있으면 언제든. 텀은 들쭉날쭉.',
      avoid: '감정 상했다고 티 내기(더 놀려요), 뻔한 대답',
      line: '"너는 왜 그렇게 생각해? 나는 반대인데, 한번 들어볼게."' },
    ESTJ: { nick: '추진력 팀장',
      signal: '일정과 계획을 직접 잡아요. 책임지는 모습으로 마음을 보여줘요.',
      cool: '비효율적이라고 판단하면 정리해버려요. 말이 짧아지면 신호예요.',
      contact: '업무적인 톤, 필요한 것만 빠르게.',
      avoid: '우유부단, 말 바꾸기',
      line: '"이번 주 금요일 어때? 시간 되면 내가 자리 잡을게."' },
    ESFJ: { nick: '챙김 요정',
      signal: '내 주변 사람과 일정까지 기억하고 먼저 챙겨요.',
      cool: '서운함이 쌓이면 갑자기 정색해요. 그 전에 신호가 많아요.',
      contact: '규칙적이고 답장이 빨라요.',
      avoid: '무관심·무응답, 고마움 표현 안 하기',
      line: '"요즘 힘들어 보여서. 뭐 필요한 거 없어?"' },
    ENFJ: { nick: '온도 높은 리더',
      signal: '내 가능성을 말해주고, 사람들 앞에서 자연스럽게 챙겨요.',
      cool: '실망하면 책임감 때문에 더 어색해져요. 도망가지 않고 어색해하는 게 특징이에요.',
      contact: '다정하고 길게. 답장도 성실해요.',
      avoid: '냉소, 사람들 앞에서 무시',
      line: '"너는 이런 게 강점인 것 같아. 나는 그게 좋아."' },
    ENTJ: { nick: '목표 지향 지휘자',
      signal: '시간을 내고 계획에 나를 넣어요. 표현이 직접적이에요.',
      cool: '목표가 아니면 정리해요. 밀당을 하지 않는 타입이에요.',
      contact: '결론 중심, 답장이 빨라요.',
      avoid: '결정 미루기, 감정으로 압박',
      line: '"나는 너랑 더 알아가고 싶어. 너는 어떻게 생각해?"' }
  };
  const MBTI_CODES = Object.keys(MBTI_TYPES);

  /* ---------------------------------------------------------
     3. 관계 상황
     --------------------------------------------------------- */
  const SITUATIONS = [
    { key: 'group', label: '단톡·모임에서만 봄', mod: -6, init: -8,
      short: '접점이 적어 신호가 흐릿한 구간',
      reason: '모임에서는 원래 "여럿 중 하나"로 행동해요. 그 자리에서의 다정함은 호감이어도 확신은 아니에요. 지금 부족한 건 감정이 아니라 둘만 있을 기회예요.',
      avoid: '모임 단톡에서 은근히 티 내기',
      point: '모임이 끝난 뒤 1:1로 이어지는지가 진짜 신호예요.' },
    { key: 'sometimes', label: '가끔 먼저 연락 옴', mod: 8, init: 14,
      short: '호감은 있는데 아직 확신이 없는 구간',
      reason: '상대가 먼저 트는 횟수가 곧 온도예요. 지금은 호감은 있지만 "내 사람"으로 확정되지 않은 상태라, 답장의 길이보다 질문이 들어있는지를 보세요.',
      avoid: '답장 시간으로 마음 추측하기',
      point: '짧아도 질문이 있으면 관심, 길어도 질문이 없으면 정리 중이에요.' },
    { key: 'fading', label: '연락이 뜸해짐', mod: -9, init: -12,
      short: '온도가 내려간 게 아니라 조절 중인 구간',
      reason: '뜸해진 이유는 두 가지 중 하나예요. 진짜 바빠서(답장은 짧아도 질문은 있음) 혹은 스스로 온도를 조절하려고(답장은 길어도 질문이 없음). 이 차이가 다음 행동을 정해요.',
      avoid: '"왜 연락이 없냐"는 추궁',
      point: '마지막 대화에서 상대가 먼저 꺼낸 질문이 있었는지 떠올려 보세요.' },
    { key: 'flirting', label: '이미 썸 타는 중', mod: 13, init: 22,
      short: '신호는 오가는데 이름이 없는 구간',
      reason: '이미 서로 신호를 주고받고 있어요. 여기서 오래 끌면 "편한 사람"으로 굳어요. 지금 필요한 건 감정 확인이 아니라 장면 전환이에요.',
      avoid: '확인만 반복하고 아무 데도 안 가기',
      point: '같이 뭔가를 "해내면" 관계가 자연스럽게 넘어가요.' },
    { key: 'ifirst', label: '내가 주로 먼저 연락함', mod: -3, init: -6,
      short: '내가 트는 쪽이라 상대가 받기만 하는 구간',
      reason: '호감이 없어서가 아니라, 굳이 애쓸 필요를 못 느끼는 상태예요. 내가 매번 트면 상대는 편해지고 나는 지쳐요. 한 번 비우면 진짜 온도가 보여요.',
      avoid: '연락을 끊고 "네가 먼저 해봐"를 시험하기',
      point: '내가 한 번 쉬었을 때 상대가 트는지가 진짜 신호예요.' },
    { key: 'daily', label: '직장·학교에서 매일 봄', mod: 3, init: 6,
      short: '일상의 편안함이 설렘을 덮고 있는 구간',
      reason: '매일 보는 사이라 호감과 생활이 섞여 있어요. 익숙함이 설렘을 덮고 있는 상태라, 장소를 바꾸는 게 가장 빠른 신호예요.',
      avoid: '회사·학교 안에서만 만나기',
      point: '업무 얘기가 아닌 대화가 3분 이상 이어지면 신호예요.' }
  ];

  /* ---------------------------------------------------------
     4. 유틸
     --------------------------------------------------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* 만세력 일주(日柱) 계산 — JDN 기반, 1900~2015 양력 정확
     1949-10-01 甲子日 · 1983-09-24 乙卯日 등 실제 만세력과 대조 완료 */
  function dayPillarIndex(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    const jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    return (((jdn + 49) % 60) + 60) % 60;
  }

  function computePerson(input) {
    const yi = dayPillarIndex(input.y, input.m, input.d);
    const dayStem = STEMS[yi % 10];
    const dayBranch = BRANCHES[yi % 12];
    // 년주: 입춘(2/4경) 기준 간이 보정
    let yYear = input.y;
    if (input.m < 2 || (input.m === 2 && input.d < 4)) yYear -= 1;
    const yearStem = STEMS[(((yYear - 4) % 10) + 10) % 10];
    const yearBranch = BRANCHES[(((yYear - 4) % 12) + 12) % 12];

    const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    [yearStem, yearBranch, dayStem, dayBranch].forEach((x) => { counts[x.el] += 1; });
    let strong = ELS[0], weak = ELS[0];
    ELS.forEach((el) => {
      if (counts[el] > counts[strong]) strong = el;
      if (counts[el] < counts[weak]) weak = el;
    });

    return {
      y: input.y, m: input.m, d: input.d,
      mbti: input.mbti || null,
      dayStem, dayBranch, yearStem, yearBranch,
      ilju: dayStem.ko + dayBranch.ko,
      iljuHan: dayStem.han + dayBranch.han,
      counts, strong, weak,
      dateLabel: input.y + '.' + String(input.m).padStart(2, '0') + '.' + String(input.d).padStart(2, '0')
    };
  }

  function sipsungOf(meStem, youStem) {
    const samePolarity = meStem.yang === youStem.yang;
    let name;
    if (meStem.el === youStem.el) name = samePolarity ? '비견' : '겁재';
    else if (GEN[meStem.el] === youStem.el) name = samePolarity ? '식신' : '상관';
    else if (CTL[meStem.el] === youStem.el) name = samePolarity ? '편재' : '정재';
    else if (CTL[youStem.el] === meStem.el) name = samePolarity ? '편관' : '정관';
    else name = samePolarity ? '편인' : '정인';
    return Object.assign({ name }, SIPSUNG[name]);
  }

  const YUKHAP = [['자', '축'], ['인', '해'], ['묘', '술'], ['진', '유'], ['사', '신'], ['오', '미']];
  const SAMHAP = [['인', '오', '술'], ['해', '묘', '미'], ['신', '자', '진'], ['사', '유', '축']];
  const CHUNG = [['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해']];
  const HYEONG = [['인', '사'], ['사', '신'], ['자', '묘'], ['축', '술'], ['술', '미']];

  function branchRelation(a, b) {
    const p = [a.ko, b.ko];
    const has = (list) => list.some((pair) => pair[0] === p[0] && pair[1] === p[1] || pair[0] === p[1] && pair[1] === p[0]);
    if (has(YUKHAP)) return { type: '육합', score: 8, short: '일지가 서로 끌어당기는 합 — 처음부터 말이 통하는 배열이에요', detail: '일지(관계 자리)가 육합으로 묶여 있어요. 이 배열은 설명하기 어려운 편안함과 끌림이 같이 와요. 대신 너무 빨리 가까워져서 서로를 당연하게 여기기 쉬워요.' };
    if (SAMHAP.some((g) => g.indexOf(p[0]) > -1 && g.indexOf(p[1]) > -1)) return { type: '삼합', score: 6, short: '같은 방향을 보는 합 — 취향과 리듬이 겹쳐요', detail: '일지가 같은 삼합 안에 있어요. 좋아하는 것과 생활 리듬이 비슷해서 함께 있을 때 피로가 적어요. 대신 자극이 적어서 설렘이 천천히 데워져요.' };
    if (has(CHUNG)) return { type: '충', score: -7, short: '일지가 정면으로 부딪히는 충 — 끌림과 마찰이 같이 와요', detail: '일지가 충으로 부딪혀요. 이 배열은 끌림이 강한 대신 사소한 말투에 크게 흔들려요. 감정이 올라온 순간에 말하면 관계가 상해요.' };
    if (has(HYEONG)) return { type: '형', score: -4, short: '서로를 예민하게 건드리는 형 — 가까울수록 말조심', detail: '일지가 형으로 얽혀 있어요. 가까워질수록 서로의 예민한 곳을 정확히 건드려요. 농담의 선을 꼭 지켜야 오래가요.' };
    if (p[0] === p[1]) return { type: '동일', score: 2, short: '같은 기운이 겹친 일지 — 편하지만 자극은 적어요', detail: '두 사람의 일지가 같아요. 설명이 필요 없을 만큼 편한데, 그 편안함이 설렘을 덮을 수 있어요. 한 사람이 조금 다른 결을 만들어줘야 해요.' };
    return { type: '무난', score: 0, short: '무난한 배열 — 관계를 만드는 건 결국 행동이에요', detail: '일지에 특별한 합도 충도 없어요. 사주가 밀어주지는 않지만 막지도 않아요. 이 경우엔 상대의 행동 신호가 훨씬 중요해요.' };
  }

  function mbtiChemistry(a, b) {
    if (!a || !b) {
      const t = MBTI_TYPES[a || b];
      const pair = !a && !b
        ? 'MBTI를 몰라서 사주 신호와 행동만으로 읽었어요.'
        : (a ? '내 MBTI(' + t.nick + ')만 있어서, 상대는 사주 신호로 채워서 읽었어요.' : '상대 MBTI(' + t.nick + ')만 있어서, 내 쪽은 사주 신호로 채워서 읽었어요.');
      return {
        known: false, score: 57,
        pair: pair,
        detail: '한쪽 MBTI만 있으면 사주 일주와 관계 상황의 비중이 커져요. 아래 분석은 그 기준으로 계산했어요.'
      };
    }
    let s = 48;
    const out = [];
    if (a[0] !== b[0]) { s += 7; out.push('에너지 방식이 반대라 서로가 신선해요'); }
    else if (a[0] === 'E') { s += 3; out.push('둘 다 밖으로 나가는 편이라 만나면 텐션이 올라가요'); }
    else { s += 2; out.push('둘 다 조용한 편이라 먼저 말을 트는 쪽이 필요해요'); }

    if (a[1] === b[1]) {
      s += 12;
      out.push(a[1] === 'N' ? '같은 N이라 말이 통하고 상상의 속도가 비슷해요' : '같은 S라 현실 감각이 잘 맞아요');
    } else {
      s += 1;
      out.push('한 명은 큰 그림(N), 한 명은 현실 디테일(S) — 통역이 필요한 대신 서로에게 없던 걸 채워요');
    }

    if (a[2] === b[2]) {
      s += 8;
      out.push(a[2] === 'T' ? '둘 다 논리형이라 애정 표현을 말로 해야 전달돼요' : '둘 다 감정형이라 서운함은 바로 말로 풀어야 해요');
    } else {
      s += 2;
      out.push('한 명은 해결(T), 한 명은 공감(F)을 원해요');
    }

    if (a[3] === b[3]) {
      s += 5;
      out.push(a[3] === 'J' ? '둘 다 계획형이라 약속이 잘 지켜져요' : '둘 다 즉흥형이라 편하지만 계획은 아무도 안 세워요');
    } else {
      s += 3;
      out.push('계획형(J)과 즉흥형(P) — 시간 약속에서만 규칙을 정하면 편해요');
    }

    return { known: true, score: s, pair: out.slice(0, 2).join('. ') + '.', detail: out.join('. ') + '.' };
  }

  /* ---------------------------------------------------------
     5. 분석
     --------------------------------------------------------- */
  function analyze(meIn, youIn, sitKey) {
    const me = computePerson(meIn);
    const you = computePerson(youIn);
    const sit = SITUATIONS.find((s) => s.key === sitKey) || SITUATIONS[1];
    const sip = sipsungOf(me.dayStem, you.dayStem);
    const rel = branchRelation(me.dayBranch, you.dayBranch);
    const chem = mbtiChemistry(me.mbti, you.mbti);

    const seed = hashStr([meIn.y, meIn.m, meIn.d, youIn.y, youIn.m, youIn.d,
      me.mbti || '-', you.mbti || '-', sitKey].join('|'));
    const jitter = (seed % 7) - 3;

    let temp = 38 + (chem.score - 50) * 0.55 + rel.score * 0.9 + sip.tone * 1.2 + sit.mod + jitter;
    if (!you.mbti) temp += 1;
    temp = Math.round(clamp(temp, 27, 96));

    let probBase = 34 + sit.init + rel.score * 1.1 + sip.initiative + jitter;
    if (you.mbti) probBase += (you.mbti[0] === 'E' ? 14 : 2); else probBase += 6;
    const prob = Math.round(clamp(probBase, 15, 93));
    const reply = Math.round(clamp(prob + 12 + (seed % 7), 30, 97));

    const meType = me.mbti ? MBTI_TYPES[me.mbti] : null;
    const youType = you.mbti ? MBTI_TYPES[you.mbti] : null;

    const title = pickTitle(you, youType, sip, rel, sit, seed);

    return {
      me, you, sit, sip, rel, chem, seed, temp, prob, reply,
      meType, youType, title,
      verdict: verdictFor(temp, sit, youType, rel),
      premium: buildPremium(me, you, youType, meType, sip, rel, sit, prob, reply, seed, temp)
    };
  }

  function verdictFor(temp, sit, youType, rel) {
    if (temp >= 80) return '상대도 거의 마음을 정했어요. 지금 남은 변수는 <b>타이밍</b>뿐이에요.';
    if (temp >= 65) return '호감은 확실한데, 확신이 없어 <b>한 발 물러나 있는</b> 상태예요.';
    if (temp >= 50) return '관심은 있지만 아직 나로 확정되지 않은 <b>탐색 구간</b>이에요.';
    if (temp >= 35) return '호의와 호감 사이. 신호를 키우면 넘어올 수 있는 <b>온도</b>예요.';
    return '지금은 온도가 낮아요. 감정을 밀기보다 <b>접점을 새로 만드는 게</b> 먼저예요.';
  }

  function pickTitle(you, youType, sip, rel, sit, seed) {
    const code = you.mbti || '';
    const isI = code[0] === 'I';
    const isE = code[0] === 'E';
    const isN = code[1] === 'N';
    const isT = code[2] === 'T';
    const isF = code[2] === 'F';

    const c = [
      { key: 'wall', title: '겉은 철벽, 속은 무장해제형', sub: '말은 퉁명, 신호는 다정',
        score: (isI ? 2 : 0) + (isT ? 1 : 0) + (['정관', '편관'].indexOf(sip.name) > -1 ? 2 : 0) + (['daily', 'ifirst'].indexOf(sit.key) > -1 ? 1 : 0) },
      { key: 'spark', title: '티키타카 불꽃형', sub: '놀리다 보면 어느새 진심',
        score: (isE ? 2 : 0) + (['식신', '상관'].indexOf(sip.name) > -1 ? 2 : 0) + (sit.key === 'flirting' ? 1 : 0) },
      { key: 'parallel', title: '말 안 해도 통하는 평행이론형', sub: '눈만 마주쳐도 아는 사이',
        score: (['육합', '삼합'].indexOf(rel.type) > -1 ? 3 : 0) + (isN ? 1 : 0) },
      { key: 'tension', title: '밀당이 약이 되는 긴장감형', sub: '당길수록 가까워지는 사이',
        score: (sip.name === '편관' ? 3 : 0) + (rel.type === '충' ? 2 : 0) + (isT ? 1 : 0) },
      { key: 'haven', title: '서로가 서로의 안식처형', sub: '옆에 있으면 이상하게 편한',
        score: (['편인', '정인'].indexOf(sip.name) > -1 ? 3 : 0) + (isF ? 1 : 0) + (rel.type === '육합' ? 1 : 0) },
      { key: 'slow', title: '한 발씩 다가가는 온도차형', sub: '속도는 다르지만 방향은 같음',
        score: (['fading', 'group'].indexOf(sit.key) > -1 ? 3 : 0) + (isI ? 1 : 0) },
      { key: 'edge', title: '친구에서 연인으로 넘어가는 경계형', sub: '지금이 그 선',
        score: (['flirting', 'sometimes'].indexOf(sit.key) > -1 ? 2 : 0) + (sip.name === '비견' ? 2 : 0) }
    ];
    c.forEach((it) => { it.score += (hashStr(it.key + seed) % 100) / 1000; });
    c.sort((x, y) => y.score - x.score);
    return c[0];
  }

  function buildPremium(me, you, youType, meType, sip, rel, sit, prob, reply, seed, temp) {
    const youEl = you.dayStem.el;
    const days = ['월', '화', '수', '목', '금'];
    const day = days[seed % days.length];
    const slot = TIME_SLOT[you.dayBranch.ko];

    /* --- 1. 진짜 이유 --- */
    const warm = ['flirting', 'sometimes', 'daily'].indexOf(sit.key) > -1;
    const reasons = [];
    reasons.push({
      tag: 'MBTI', cls: 'm',
      text: youType
        ? (warm
          ? '지금 보이는 신호는 <b>' + esc(youType.nick) + '</b> 유형이 호감 있을 때 나오는 기본값이에요. ' + youType.signal
          : '지금의 거리감은 <b>' + esc(youType.nick) + '</b> 유형의 기본값이에요. ' + youType.cool)
        : '상대 MBTI가 없어서 이 부분은 비워두고, 사주와 행동 신호로만 읽었어요. 대신 연락 스타일이 중요한 단서가 돼요 — ' + (youEl === '수' ? '느리고 조용하지만, 마음이 있으면 답장의 질이 달라져요.' : youEl === '화' ? '빠르고 즉흥적이라, 텀이 길어지면 그게 신호예요.' : youEl === '금' ? '필요할 때만 정확하게, 대신 답장에 군더더기가 없어요.' : '필요한 말만 하는 편이라, 사적인 질문이 나오면 관심이 생긴 거예요.')
    });
    reasons.push({
      tag: '사주', cls: 's',
      text: '<b>' + you.ilju + '일주(' + you.dayStem.img + ')</b>라 ' + ELEMENT_LOVE[youEl] + ' ' + rel.detail
    });
    reasons.push({ tag: '상황', cls: 'c', text: sit.reason });

    /* --- 2. 연락 확률 & 골든타임 --- */
    const probVerdict = prob >= 60
      ? '기다리기보다 한 번 트는 쪽이 빨라요. 단, 두 번 연속은 금지.'
      : prob >= 45
        ? '한 번은 내가 트고, 그다음은 반드시 상대 반응을 보세요.'
        : '지금은 기다리는 쪽이 유리해요. 대신 접점을 새로 만드는 게 먼저예요.';
    const probWhy = [
      youType ? '상대는 ' + esc(youType.nick) + ' — ' + youType.contact : '사주로 볼 때 ' + you.ilju + '일주는 연락이 ' + (youEl === '수' ? '느리고 조용한' : youEl === '화' ? '빠르고 즉흥적인' : '필요할 때만 하는') + ' 편이에요.',
      '지금은 ' + sit.short + '. 확률은 이 상황과 상대 기질을 함께 계산한 값이에요.'
    ];

    /* --- 3. 하면 안 되는 것 / 먹히는 말 --- */
    const donts = [
      youType ? youType.avoid : ELEMENT_AVOID[youEl] + ' (사주 기준)',
      ELEMENT_AVOID[youEl] + ' — 상대 일간이 ' + youEl + ' 기운이라 특히 예민해요',
      sit.avoid
    ];
    const says = [
      {
        label: '가볍게 트는 첫 문장',
        text: firstLine(sit.key, youType, youEl)
      },
      {
        label: '분위기 넘길 때',
        text: youType ? youType.line : '"요즘 네가 좋아하는 거 뭐야? 나도 궁금해졌어."'
      }
    ];

    /* --- 4주 흐름 --- */
    const weeks = [
      { n: 'W1', title: '온도 재기', body: '관찰 포인트: ' + (youType ? youType.signal : ELEMENT_LOVE[youEl]) + ' 이번 주엔 먼저 다가가지 말고 이 신호만 세어보세요.' },
      { n: 'W2', title: '접점 만들기', body: weekTwoAction(sit.key) },
      { n: 'W3', title: '온도 확인', body: '1:1로 1시간 약속을 제안하세요. "같이"가 들어간 구체적인 제안이 좋아요. 거절당해도 관계가 깨지지 않는 수준으로.' },
      { n: 'W4', title: '정리', body: '확답을 요구하지 말고 내 태도를 정하세요. 상대가 움직였으면 한 걸음 더, 아니면 내 에너지를 다른 곳으로 돌리세요.' }
    ];

    const risk = rel.type === '충'
      ? '끌림이 강한 만큼 말투 하나에 크게 흔들려요. 화가 올라올 때는 말하지 말고 하루 뒤에 말하세요.'
      : (youType && meType && youType && you.mbti[2] !== me.mbti[2])
        ? '상대는 해결하려 하고 나는 공감받고 싶어 해요. "조언 말고 들어줘"를 미리 말해두면 절반은 해결돼요.'
        : youEl === '금'
          ? '정확한 말투를 무관심으로 오해하기 쉬워요. 말의 온도보다 행동의 빈도를 보세요.'
          : '온도가 오르면 내가 먼저 다가가고 싶어져요. 속도를 상대에 맞추는 게 오래 가는 길이에요.';

    const checks = [
      '답장에 질문이 들어있는가 (길이보다 질문)',
      '내가 보낸 것과 상대가 보낸 것의 비율이 6:4 안쪽인가',
      '만나기로 한 약속을 상대가 먼저 확인하는가',
      '대화가 업무·용건에서 사적인 쪽으로 넘어가는가',
      '내가 연락을 하루 쉬었을 때 상대가 트는가'
    ];

    const conclusion = temp >= 65
      ? '<b>호감 7 : 거리 3</b> — 마음은 이미 상대 쪽에 있어요. 표현을 아끼는 이유가 아래에 있어요.'
      : temp >= 50
        ? '<b>호감 6 : 거리 4</b> — 호감은 있지만 아직 "나"로 결정되지 않았어요. 지금은 온도를 확인하는 구간이에요.'
        : temp >= 35
          ? '<b>호감 4 : 거리 6</b> — 호의는 확실해요. 연애 감정으로 넘어오려면 장면 전환이 필요해요.'
          : '<b>호감 3 : 거리 7</b> — 지금은 감정보다 접점이 부족한 상태예요.';

    const oneThing = prob >= 60
      ? '이번 주 ' + day + '요일 ' + slot.time + ', 가벼운 안부 하나만. 그 외에는 먼저 보내지 않기.'
      : prob >= 45
        ? '이번 주 안에 1:1 약속을 한 번 제안하기. 거절당해도 관계가 깨지지 않는 수준으로.'
        : '내가 트는 횟수를 절반으로 줄이고, 이번 주는 상대가 트는지만 세어보기.';

    return {
      reasons, probVerdict, probWhy, conclusion, oneThing,
      golden: {
        day: day,
        time: slot.time,
        why: slot.why
      },
      reply,
      donts, says, weeks, risk, checks,
      marker: sit.point
    };
  }

  const TIME_SLOT = {
    자: { time: '밤 10시~12시', why: '조용해질 때 감정이 올라오는 기운이라, 낮보다 밤에 답장이 길어져요.' },
    축: { time: '주말 오후 3시~5시', why: '주말 늦은 오후에 마음이 풀리는 기운이에요. 약속 잡기 좋은 시간.' },
    인: { time: '오전 9시~11시', why: '아침에 기운이 올라오는 일주라, 하루를 시작하며 연락하면 반응이 좋아요.' },
    묘: { time: '오전 10시~12시', why: '아침 햇살에 마음이 열리는 일주예요. 가벼운 안부가 잘 먹혀요.' },
    진: { time: '주말 오전 10시~12시', why: '주말 아침의 여유가 이 일주에게는 가장 편한 시간이에요.' },
    사: { time: '점심 12시~2시', why: '낮의 활기가 오르는 시간. 짧고 밝은 연락이 잘 통해요.' },
    오: { time: '낮 12시~2시', why: '한낮에 에너지가 가장 높은 일주라, 그때의 연락이 자연스러워요.' },
    미: { time: '주말 오후 2시~4시', why: '느긋한 주말 오후에 마음이 부드러워지는 일주예요.' },
    신: { time: '저녁 7시~9시', why: '하루를 정리하는 저녁에 마음이 열려요. 너무 늦으면 부담스러워해요.' },
    유: { time: '저녁 7시~10시', why: '저녁 시간에 감정이 또렷해지는 일주라, 그때 말이 잘 정리돼요.' },
    술: { time: '주말 저녁 6시~9시', why: '주말 저녁, 편한 옷차림의 대화에서 마음이 풀려요.' },
    해: { time: '밤 9시~11시', why: '밤에 생각이 깊어지는 일주예요. 감정적인 말은 이 시간에 잘 통해요.' }
  };

  function firstLine(sitKey, youType, youEl) {
    const base = {
      group: '"다음 모임 때 이거 같이 해볼래? 나 혼자 하기엔 아까워서."',
      sometimes: '"네가 보낸 그 링크 보고 생각났는데, 나도 그거 궁금했어."',
      fading: '"요즘 바쁜가 보다. 힘들면 말 안 해도 되고, 시간 날 때 밥 한 번."',
      flirting: '"오늘 뭐 해? 갑자기 네 생각나서."',
      ifirst: '"이번엔 네가 생각날 때 알려줘. 나는 기다릴게."',
      daily: '"오늘 점심 같이? 5분만."'
    };
    return base[sitKey] || '"요즘 어떻게 지내? 생각나서."';
  }

  function weekTwoAction(sitKey) {
    const map = {
      group: '모임이 끝난 뒤 2차에서 10분만 단둘이 이야기해 보세요. 그 10분이 다음 초대를 만듭니다.',
      sometimes: '상대가 보낸 것에 구체적으로 답하고, 그 끝에 가벼운 질문 하나를 붙이세요. 대화를 내가 끊지 않는 게 포인트.',
      fading: '가벼운 안부를 한 번만 보내고 답장의 질문 유무를 확인하세요. 질문이 없으면 한 발 물러나세요.',
      flirting: '같이 해볼 작은 일 하나를 제안하세요. 전시·산책·맛집처럼 1시간이면 끝나는 것으로.',
      ifirst: '연락을 한 번 덜 보내보세요. 상대가 트는지 보는 게 이번 주의 목적이에요.',
      daily: '업무 동선 밖에서 5분을 만드세요. 커피, 점심, 퇴근길 한 정거장.'
    };
    return map[sitKey] || map.sometimes;
  }

  /* ---------------------------------------------------------
     6. 입력 화면 렌더
     --------------------------------------------------------- */
  const sel = { me: null, you: null };
  const mbtiSel = { me: null, you: null };

  function fillSelects() {
    const yNow = 2015;
    ['me', 'you'].forEach((p) => {
      const y = $('#' + p + '-year');
      let html = '<option value="">년</option>';
      for (let i = yNow; i >= 1900; i--) html += '<option value="' + i + '">' + i + '년</option>';
      y.innerHTML = html;
      let m = '<option value="">월</option>';
      for (let i = 1; i <= 12; i++) m += '<option value="' + i + '">' + i + '월</option>';
      $('#' + p + '-month').innerHTML = m;
      renderDays(p);
    });
  }

  function renderDays(p) {
    const y = +$('#' + p + '-year').value;
    const m = +$('#' + p + '-month').value;
    const dSel = $('#' + p + '-day');
    const prev = +dSel.value || 0;
    let max = 31;
    if (y && m) max = new Date(y, m, 0).getDate();
    let html = '<option value="">일</option>';
    for (let i = 1; i <= max; i++) html += '<option value="' + i + '">' + i + '일</option>';
    dSel.innerHTML = html;
    if (prev && prev <= max) dSel.value = String(prev);
  }

  function buildMbtiGrid(p) {
    const host = $('#' + p + '-mbti');
    let html = '';
    MBTI_CODES.forEach((code) => {
      html += '<button type="button" class="mbti-btn" data-code="' + code + '" aria-pressed="false">' + code + '</button>';
    });
    html += '<button type="button" class="mbti-btn unknown" data-code="UNKNOWN" aria-pressed="false">잘 모름 · MBTI 없이 볼게요</button>';
    host.innerHTML = html;
  }

  function buildSituations() {
    const host = $('#situation-chips');
    let html = '';
    SITUATIONS.forEach((s, i) => {
      html += '<label class="chip" data-key="' + s.key + '">' +
        '<input type="radio" name="situation" value="' + s.key + '">' + esc(s.label) + '</label>';
    });
    host.innerHTML = html;
  }

  function readDate(p) {
    const y = +$('#' + p + '-year').value;
    const m = +$('#' + p + '-month').value;
    const d = +$('#' + p + '-day').value;
    if (!y || !m || !d) return null;
    return { y: y, m: m, d: d };
  }

  function updatePillarChip(p) {
    const chip = $('#' + p + '-pillar');
    const dt = readDate(p);
    if (!dt) {
      chip.textContent = '생년월일을 선택하면 일주가 나와요';
      chip.classList.remove('on');
      return;
    }
    const person = computePerson(Object.assign({}, dt, { mbti: null }));
    chip.textContent = person.ilju + '일주 · ' + person.dayStem.el + ' 기운';
    chip.classList.add('on');
  }

  function setMbti(p, code) {
    mbtiSel[p] = (mbtiSel[p] === code) ? null : code;
    $$('#' + p + '-mbti .mbti-btn').forEach((btn) => {
      const on = btn.dataset.code === mbtiSel[p];
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------------------------------------------------------
     7. 결과 렌더
     --------------------------------------------------------- */
  let current = null;
  let unlocked = BETA_FREE_MODE;
  if (!BETA_FREE_MODE) {
    try { unlocked = localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { unlocked = false; }
  }

  function renderResult(model) {
    current = model;
    const root = $('#result-root');
    const temp = model.temp;
    const circ = 2 * Math.PI * 94;

    const meMeta = model.me.dayStem.el + ' 기운';
    const youMeta = model.you.dayStem.el + ' 기운';

    let html = '';

    /* hero */
    html += '<section class="result-hero">' +
      '<p class="kicker">상대가 나를 보는 온도</p>' +
      '<div class="gauge-wrap"><div class="gauge">' +
        '<svg viewBox="0 0 220 220" aria-hidden="true">' +
          '<defs><linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#FFD6DE"/><stop offset="52%" stop-color="#F0778F"/><stop offset="100%" stop-color="#C93C60"/>' +
          '</linearGradient></defs>' +
          '<circle class="track" cx="110" cy="110" r="94"></circle>' +
          '<circle class="bar" cx="110" cy="110" r="94" style="--circ:' + circ.toFixed(1) + ';stroke-dashoffset:' + circ.toFixed(1) + '"></circle>' +
        '</svg>' +
        '<div class="gauge-center">' +
          '<div class="gauge-num"><span id="gauge-num">0</span><span class="deg">°</span></div>' +
          '<div class="gauge-label">속마음 온도</div>' +
        '</div>' +
      '</div></div>' +
      '<h1 class="chemi-title">' + esc(model.title.title) + '</h1>' +
      '<p class="chemi-sub">' + esc(model.title.sub) + '</p>' +
      '<p class="chemi-verdict">' + model.verdict + '</p>' +
      '<div class="duo">' +
        '<div class="duo-person"><div class="duo-role">나</div><div class="duo-name">' + esc(model.me.ilju) + '일주</div><div class="duo-meta">' + esc(meMeta) + ' · ' + (model.me.mbti || 'MBTI ?') + '</div></div>' +
        '<div class="duo-x">×</div>' +
        '<div class="duo-person"><div class="duo-role">그 사람</div><div class="duo-name">' + esc(model.you.ilju) + '일주</div><div class="duo-meta">' + esc(youMeta) + ' · ' + (model.you.mbti || 'MBTI ?') + '</div></div>' +
      '</div>' +
    '</section>';

    /* free 3 insights */
    html += '<section class="insight-card">' +
      '<div class="insight"><span class="insight-tag">사주</span><p><b>' + esc(model.me.ilju) + ' × ' + esc(model.you.ilju) + '</b> · ' + esc(model.rel.short) + '. 내 사주는 ' + model.me.strong + ' 기운이 ' + model.me.counts[model.me.strong] + '개로 가장 강하고, 상대는 ' + model.you.strong + ' 기운이 중심이에요.</p></div>' +
      '<div class="insight"><span class="insight-tag mbti">MBTI</span><p>' + esc(model.chem.pair) + (model.youType ? ' 상대는 <b>' + esc(model.youType.nick) + '</b>.' : '') + '</p></div>' +
      '<div class="insight"><span class="insight-tag sit">상황</span><p><b>' + esc(model.sit.label) + '</b> — ' + esc(model.sit.short) + '.</p></div>' +
    '</section>';

    /* premium */
    if (unlocked) {
      html += renderPremium(model);
    } else {
      html += renderLocked();
    }

    if (BETA_FREE_MODE) html += renderShare();

    /* footnote */
    html += '<p class="footnote"><b>계산 근거</b> · 일주는 만세력 일진(양력 1900~2015) 기준, 년주는 입춘 보정 간이 계산이에요. 오행·십성은 일간과 일지의 관계로 단순화했고, MBTI는 4개 지표 조합으로 점수화했어요. 같은 입력이면 항상 같은 결과가 나옵니다.</p>';

    root.innerHTML = html;

    if (!unlocked && !BETA_FREE_MODE) {
      showBuyBar(true);
      const btn = $('#open-paywall');
      if (btn) btn.textContent = PAYMENT_CONFIG.priceLabel + ' 열기';
    } else {
      showBuyBar(false);
    }

    const shareEl = $('#share-url');
    if (shareEl) shareEl.textContent = shareUrl();

    animateGauge(temp, circ);
  }

  function renderLocked() {
    const items = [
      { n: '1', title: '상대가 호감인지, 선을 긋는 진짜 이유', lines: ['지금 그 사람이 나에게 하는 행동은 호감의 다른 표현인지, 아니면 정리 중인 신호인지.', '사주 일간·일지와 MBTI를 같이 보면 이 두 가지가 꽤 다르게 읽혀요.', '판별 포인트를 하나만 알면 앞으로의 모든 답장이 다르게 보여요.'] },
      { n: '2', title: '먼저 연락 올 확률 & 골든타임', lines: ['지금 상대가 먼저 연락할 확률과, 그 확률이 가장 높아지는 요일·시간대.', '기다려야 하는지, 내가 한 번 트는 게 나은지까지 계산했어요.', '그 시간에 보내면 답장 확률이 얼마나 달라지는지도 함께.'] },
      { n: '3', title: '하면 안 되는 행동 vs 먹히는 한 마디', lines: ['상대 유형에 따라 정확히 역효과가 나는 행동 3가지.', '그리고 지금 바로 쓸 수 있는 문장 2개.', '말투·타이밍까지 상대 기질에 맞춰 정리했어요.'] }
    ];
    let html = '<div class="sec-head"><h2>여기서부터가 진짜예요</h2><span>3개 잠금</span></div>' +
      '<p class="sec-sub">무료 미리보기는 온도까지만. 아래 3가지는 전체 리포트에서 열려요.</p>';
    items.forEach((it) => {
      html += '<div class="locked-card">' +
        '<div class="locked-head"><span class="num">' + it.n + '</span>' + esc(it.title) + '</div>' +
        '<div class="locked-body">' + it.lines.map((l) => '<p>' + esc(l) + '</p>').join('') + '</div>' +
        '<div class="lock-overlay"><span class="lock-pill">🔒 잠금</span></div>' +
      '</div>';
    });
    html += '<button type="button" class="cta outline" id="cta-inline">전체 리포트 열기 — ' + PAYMENT_CONFIG.priceLabel + '</button>';
    return html;
  }

  function renderPremium(m) {
    const p = m.premium;
    let html = '';

    /* 원씽 */
    html += '<div class="sec-head"><h2>먼저, 이것만</h2><span>원씽</span></div>';
    html += '<section class="premium-card one-thing">' +
      '<div class="locked-head"><span class="num">★</span>지금 할 단 하나</div>' +
      '<div class="premium-body"><p class="onething">' + esc(p.oneThing) + '</p>' +
      '<p class="onething-sub">이 하나만 해도 이번 주는 충분해요.</p></div></section>';

    /* section 1 */
    html += '<div class="sec-head"><h2>1. 진짜 이유</h2><span>호감인지 선인지</span></div>';
    html += '<section class="premium-card">' +
      '<div class="locked-head"><span class="num">1</span>상대가 지금 내게 하는 행동의 진짜 이유</div>' +
      '<div class="premium-body">' +
        '<div class="conclusion">' + p.conclusion + '</div>' +
        p.reasons.map((r) => '<div class="reason"><span class="reason-tag ' + r.cls + '">' + r.tag + '</span><p>' + r.text + '</p></div>').join('') +
        '<p style="margin-top:10px"><b>판별 포인트</b> — ' + esc(p.marker) + '</p>' +
      '</div></section>';

    /* section 2 */
    html += '<div class="sec-head"><h2>2. 연락 확률 & 골든타임</h2><span>언제, 얼마나</span></div>';
    html += '<section class="premium-card">' +
      '<div class="locked-head"><span class="num">2</span>먼저 연락 올 확률</div>' +
      '<div class="premium-body">' +
        '<div class="prob"><div class="prob-num">' + m.prob + '<span>%</span></div>' +
          '<div class="prob-bars"><div class="prob-track"><div class="prob-fill" id="prob-fill"></div></div>' +
          '<div class="prob-cap">지금 이 상태에서 상대가 먼저 트는 확률</div></div></div>' +
        '<p>' + esc(p.probWhy[0]) + '</p>' +
        '<p>' + esc(p.probWhy[1]) + '</p>' +
        '<div class="golden"><div class="g-label">GOLDEN TIME</div>' +
          '<div class="g-time">이번 주 ' + p.golden.day + '요일 · ' + p.golden.time + '</div>' +
          '<div class="g-why">' + esc(p.golden.why) + '</div></div>' +
        '<p><b>이때 보내면 답장 확률 ' + p.reply + '%</b> — ' + esc(p.probVerdict) + '</p>' +
      '</div></section>';

    /* section 3 */
    html += '<div class="sec-head"><h2>3. 하면 안 되는 것 / 먹히는 말</h2><span>오늘 바로</span></div>';
    html += '<section class="premium-card">' +
      '<div class="locked-head"><span class="num">3</span>지금 하면 안 되는 행동</div>' +
      '<div class="premium-body">' +
        '<ul class="dont-list">' + p.donts.map((d) => '<li><span class="x">✕</span><span>' + esc(d) + '</span></li>').join('') + '</ul>' +
        p.says.map((s) => '<div class="say-box"><div class="s-label">' + esc(s.label) + '</div><p>' + esc(s.text) + '</p></div>').join('') +
        '<p class="say-note">보내기 전 규칙: 답장은 상대가 보낸 뒤 2~6시간 안에. 같은 날 두 번 연속은 보내지 않기.</p>' +
      '</div></section>';

    /* extra */
    html += '<div class="sec-head"><h2>앞으로 4주</h2><span>흐름</span></div>';
    html += '<section class="premium-card"><div class="premium-body">' +
      '<div class="weeks">' + p.weeks.map((w) => '<div class="week"><span class="week-n">' + w.n + '</span><div><b>' + esc(w.title) + '</b><p>' + esc(w.body) + '</p></div></div>').join('') + '</div>' +
      '</div></section>';

    html += '<div class="sec-head"><h2>리스크 & 체크리스트</h2><span>오래 가려면</span></div>';
    html += '<section class="premium-card"><div class="premium-body">' +
      '<p><b>이 관계의 리스크</b> — ' + esc(p.risk) + '</p>' +
      '<ul class="checklist">' + p.checks.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
      '</div></section>';

    html += '<button type="button" class="cta ghost" id="again-btn" style="margin-top:14px">다른 사람으로 다시 보기</button>';

    return html;
  }

  /* 오픈 베타 — 공유 카드 */
  function shareUrl() {
    return location.origin + location.pathname;
  }

  function renderShare() {
    const canNative = typeof navigator.share === 'function';
    return '<section class="share-card">' +
      '<p class="share-kicker">오픈 베타 · 무료 공개</p>' +
      '<h2>친구한테 이 링크 던져보기</h2>' +
      '<p class="share-sub">단톡방에 링크만 붙이면 바로 해볼 수 있어요. 설치도, 로그인도 없이요. 지금은 전체 리포트가 공짜예요.</p>' +
      '<button type="button" class="cta" data-share="copy">테스트 링크 복사하기</button>' +
      (canNative ? '<button type="button" class="cta ghost" data-share="native">카톡·SNS로 공유하기</button>' : '') +
      '<p class="share-url" id="share-url"></p>' +
      '</section>';
  }

  function copyShareLink() {
    Promise.resolve(copyText(shareUrl())).then((ok) => {
      toast(ok ? '테스트 링크를 복사했어요' : '주소창의 링크를 복사해 주세요');
    });
  }

  function nativeShare() {
    const data = {
      title: '썸각 — 사주×MBTI 썸·속마음 판독기',
      text: '사주×MBTI로 상대 속마음 온도 보기 · 지금 오픈 베타 무료',
      url: shareUrl()
    };
    navigator.share(data).then(() => {
      toast('공유 창을 열었어요');
    }).catch((err) => {
      if (err && err.name === 'AbortError') return;
      copyShareLink();
    });
  }

  function animateGauge(temp, circ) {
    const bar = $('.gauge .bar');
    const num = $('#gauge-num');
    if (!bar || !num) return;
    const target = circ * (1 - temp / 100);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { bar.style.strokeDashoffset = target.toFixed(1); });
    });
    const dur = 1200;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      num.textContent = Math.round(temp * eased);
      if (t < 1) requestAnimationFrame(tick);
      else num.textContent = temp;
    }
    requestAnimationFrame(tick);
    const pf = $('#prob-fill');
    if (pf) setTimeout(() => { pf.style.width = current.prob + '%'; }, 80);
  }

  function showBuyBar(on) {
    const bar = $('#buy-bar');
    if (BETA_FREE_MODE) on = false;
    bar.hidden = !on;
    const app = $('.app');
    if (app) app.classList.toggle('has-buybar', on);
    requestAnimationFrame(() => bar.classList.toggle('is-on', on));
  }

  /* ---------------------------------------------------------
     8. 모달 · 결제
     --------------------------------------------------------- */
  function initPaywallContent() {
    $$('[data-price]').forEach((el) => { el.textContent = PAYMENT_CONFIG.priceLabel; });
    $('#account-text').textContent = PAYMENT_CONFIG.bank.name + ' ' + PAYMENT_CONFIG.bank.account;
    $('#account-holder').textContent = PAYMENT_CONFIG.bank.holder;
    $('#support-note').textContent = PAYMENT_CONFIG.supportNote;
    $('#demo-hint').hidden = !PAYMENT_CONFIG.demoMode;
    const link = $('#transfer-link');
    if (PAYMENT_CONFIG.transferLink) {
      link.href = PAYMENT_CONFIG.transferLink;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  }

  function openPaywall() {
    if (BETA_FREE_MODE) { toast('오픈 베타 동안은 전체 리포트가 무료예요'); return; }
    const modal = $('#paywall');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const c = $('#code-input'); if (c) c.focus(); }, 320);
  }

  function closePaywall() {
    const modal = $('#paywall');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    const err = $('#code-error');
    if (err) err.hidden = true;
  }

  function tryUnlock() {
    const input = $('#code-input');
    const err = $('#code-error');
    const val = (input.value || '').replace(/\s/g, '').toUpperCase();
    const ok = PAYMENT_CONFIG.unlockCodes.some((c) => c.toUpperCase() === val) && val.length > 0;
    if (!ok) {
      err.hidden = false;
      input.classList.remove('shake');
      void input.offsetWidth;
      input.classList.add('shake');
      return;
    }
    err.hidden = true;
    unlocked = true;
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch (e) {}
    $('#result-badge').textContent = '전체 리포트 · 열람 완료';
    closePaywall();
    if (current) renderResult(current);
    toast('전체 리포트가 열렸어요');
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(() => t.classList.add('is-on'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove('is-on');
      setTimeout(() => { t.hidden = true; }, 260);
    }, 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ---------------------------------------------------------
     9. 이벤트
     --------------------------------------------------------- */
  function init() {
    fillSelects();
    buildMbtiGrid('me');
    buildMbtiGrid('you');
    buildSituations();
    initPaywallContent();

    const betaBar = $('#beta-bar');
    if (betaBar) betaBar.hidden = !BETA_FREE_MODE;

    ['me', 'you'].forEach((p) => {
      ['year', 'month', 'day'].forEach((part) => {
        $('#' + p + '-' + part).addEventListener('change', () => {
          if (part === 'year' || part === 'month') renderDays(p);
          updatePillarChip(p);
          const el = $('#' + p + '-' + part);
          el.classList.toggle('is-empty', !el.value);
        });
      });
      $('#' + p + '-mbti').addEventListener('click', (e) => {
        const btn = e.target.closest('.mbti-btn');
        if (!btn) return;
        setMbti(p, btn.dataset.code);
      });
    });

    $('#situation-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      $$('#situation-chips .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
      const radio = chip.querySelector('input');
      if (radio) radio.checked = true;
    });

    $('#reading-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const meIn = readDate('me');
      const youIn = readDate('you');
      const sitEl = $('#situation-chips .chip.is-on');
      const err = $('#form-error');
      if (!meIn) return showFormError('내 생년월일을 선택해 주세요.');
      if (!youIn) return showFormError('상대방 생년월일을 선택해 주세요.');
      if (!sitEl) return showFormError('지금 관계 상황을 하나 골라 주세요.');
      if (meIn.y < 1900 || youIn.y < 1900) return showFormError('1900년 이후 출생만 계산할 수 있어요.');
      err.hidden = true;

      const me = Object.assign({}, meIn, { mbti: mbtiSel.me && mbtiSel.me !== 'UNKNOWN' ? mbtiSel.me : null });
      const you = Object.assign({}, youIn, { mbti: mbtiSel.you && mbtiSel.you !== 'UNKNOWN' ? mbtiSel.you : null });

      const model = analyze(me, you, sitEl.dataset.key);
      $('#view-input').hidden = true;
      const rv = $('#view-result');
      rv.hidden = false;
      rv.classList.remove('view-result-enter');
      void rv.offsetWidth;
      rv.classList.add('view-result-enter');
      $('#result-badge').textContent = BETA_FREE_MODE
        ? '오픈 베타 · 전체 무료'
        : (unlocked ? '전체 리포트 · 열람 완료' : '무료 미리보기');
      renderResult(model);
      window.scrollTo({ top: 0, behavior: 'auto' });
      const btn = $('#submit-btn');
      btn.disabled = false;
    });

    $('#back-btn').addEventListener('click', () => {
      $('#view-result').hidden = true;
      $('#view-input').hidden = false;
      showBuyBar(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    /* paywall triggers (delegated for inline CTA) */
    document.addEventListener('click', (e) => {
      if (e.target.closest('#open-paywall') || e.target.closest('#cta-inline')) {
        openPaywall();
      }
      if (e.target.closest('#again-btn')) {
        $('#view-result').hidden = true;
        $('#view-input').hidden = false;
        showBuyBar(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      if (e.target.closest('[data-close]') || e.target.closest('#sheet-close')) {
        closePaywall();
      }
      const shareBtn = e.target.closest('[data-share]');
      if (shareBtn) {
        if (shareBtn.dataset.share === 'native') nativeShare();
        else copyShareLink();
      }
    });

    $('#copy-account').addEventListener('click', () => {
      const text = PAYMENT_CONFIG.bank.name + ' ' + PAYMENT_CONFIG.bank.account;
      Promise.resolve(copyText(text)).then((ok) => {
        toast(ok ? '계좌번호를 복사했어요' : '복사가 안 되면 직접 선택해 주세요');
      });
    });

    $('#unlock-btn').addEventListener('click', tryUnlock);
    $('#code-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); }
    });
    $('#code-input').addEventListener('input', () => {
      $('#code-error').hidden = true;
      $('#code-input').value = $('#code-input').value.toUpperCase();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closePaywall();
    });

    /* pay bar price label */
    const pb = $('#open-paywall');
    if (pb) pb.innerHTML = PAYMENT_CONFIG.priceLabel + '<span class="cta-sub">열기</span>';
  }

  function showFormError(msg) {
    const err = $('#form-error');
    err.textContent = msg;
    err.hidden = false;
    err.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
