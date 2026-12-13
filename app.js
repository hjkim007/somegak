/* ============================================================
   썸각 v4 — 사주×MBTI 썸·속마음 판독기
   Vanilla JS · no build · 모든 계산은 브라우저 안에서
   v4: 사주를 모르는 사람도 1초에 이해하는 말로. 4개 카드로 통합.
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
     1. 계산용 기본 데이터 (화면에는 그대로 쓰지 않아요)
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
  const GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' };  // 내가 키워주는
  const CTL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };  // 내가 누르는

  /* ---------------------------------------------------------
     2. 사람을 일상어로 옮기는 사전
     --------------------------------------------------------- */

  /* 태어난 '날'의 결 — 화면에는 이 문장만 나가요 */
  const STEM_PLAIN = {
    갑: {
      chip: '직진형',
      face: '하고 싶은 게 생기면 일단 앞으로 나아가는 편이에요. 말도 곧고 시원한 편이에요.',
      love: '마음이 가면 먼저 다가가고, 정해진 틀에 묶이는 걸 답답해해요.',
      stress: '내 방향을 미리 재단하거나 "그건 안 될 것 같아"라고 자르는 말',
      good: '내가 가려는 방향을 인정하고 같이 가줄 때'
    },
    을: {
      chip: '섬세형',
      face: '부드럽게 휘어지면서도 결국 자기 자리를 찾아요. 눈치가 빠르고 섬세한 편이에요.',
      love: '상대 기분을 먼저 읽고 맞춰줘요. 대신 속으로 참아두는 게 많아요.',
      stress: '배려를 당연하게 여기거나 무뚝뚝하게 밀어붙이는 태도',
      good: '내가 맞춰준 걸 알아봐 주고 한 번은 먼저 물어봐 줄 때'
    },
    병: {
      chip: '표현형',
      face: '기분이 얼굴에 다 보이는 편이에요. 밝고 말이 시원시원해요.',
      love: '좋으면 티가 확 나요. 숨기질 못해요. 대신 식으면 온도가 확 떨어져요.',
      stress: '무반응으로 받아내거나 내 열기를 식은 눈으로 보는 것',
      good: '내 텐션을 웃으면서 받아줄 때'
    },
    정: {
      chip: '집중형',
      face: '조용한데 한 번 꽂히면 오래 가요. 표현은 적어도 집중력이 세요.',
      love: '좋아하는 사람에게만 집중해요. 여러 사람에게 두루 잘하지는 않아요.',
      stress: '내 마음을 대충 넘기거나 여러 사람과 똑같이 대하는 것',
      good: '내 집중을 알아봐 주고 한 사람으로 대해줄 때'
    },
    무: {
      chip: '안정형',
      face: '쉽게 흔들리지 않고 묵직해요. 말보다 자리를 지키는 쪽이에요.',
      love: '천천히 마음을 열고, 한 번 정하면 잘 안 바뀌어요.',
      stress: '말이 자주 바뀌거나 약속을 가볍게 여기는 것',
      good: '약속을 지키고 판을 흔들지 않을 때'
    },
    기: {
      chip: '챙김형',
      face: '현실적이고 세심해요. 필요한 걸 미리 챙겨두는 편이에요.',
      love: '말보다 챙김으로 마음을 보여줘요. 대신 표현이 없어서 오해를 사요.',
      stress: '챙긴 걸 못 알아보거나 당연하게 여기는 것',
      good: '챙긴 걸 알아봐 주고 고맙다고 말해줄 때'
    },
    경: {
      chip: '결단형',
      face: '결정이 빠르고 말이 직설적이에요. 돌려 말하는 걸 답답해해요.',
      love: '좋으면 바로 행동으로 옮겨요. 애매하게 끄는 걸 못 견뎌요.',
      stress: '눈치 테스트나 밀당처럼 시간을 끄는 것',
      good: '하고 싶은 걸 정확하게 말해줄 때'
    },
    신: {
      chip: '기준형',
      face: '기준이 높고 섬세하게 따져요. 깔끔한 걸 좋아해요.',
      love: '마음이 열리기까지 시간이 걸려요. 대신 한 번 열면 확실해요.',
      stress: '확신도 없이 밀어붙이거나 대충 넘기는 것',
      good: '기준을 인정하고 정확하게 말해줄 때'
    },
    임: {
      chip: '자유형',
      face: '마음이 넓고 자유로워요. 답답한 걸 싫어해요.',
      love: '편하게 지내다 어느 순간 깊어지는 쪽이에요. 재촉은 금지예요.',
      stress: '속마음을 캐묻거나 확답을 요구하는 것',
      good: '기다려주고 재촉하지 않을 때'
    },
    계: {
      chip: '직감형',
      face: '조용하고 직감이 빨라요. 말보다 분위기로 먼저 알아차려요.',
      love: '속을 잘 안 보여주고 상대가 먼저 다가오길 기다려요.',
      stress: '감정을 확인하려고 몰아붙이는 것',
      good: '말없이 분위기를 맞춰줄 때'
    }
  };

  /* 관계에서의 결 — 태어난 '날'의 두 번째 글자 */
  const BRANCH_PLAIN = {
    자: { rel: '생각이 많고 밤에 마음이 깊어지는 편', pace: '낮엔 조용한데 밤에 말이 길어져요', like: '연락이 늦어도 꼬박꼬박 오는 쪽' },
    축: { rel: '한 번 정하면 천천히 오래 가는 편', pace: '자주는 아니어도 끊기지 않게 연락해요', like: '급하게 굴지 않고 차근차근 다가오는 사람' },
    인: { rel: '먼저 움직이고 앞장서는 편', pace: '생각나면 바로 연락하는 타입이에요', like: '같이 뭔가 해보자고 하는 사람' },
    묘: { rel: '다정한데 속은 단단한 편', pace: '부드럽게 말하지만 선은 안 넘어요', like: '내 다정함을 당연하게 여기지 않는 사람' },
    진: { rel: '겉은 무던한데 속에 야심이 있는 편', pace: '평소엔 조용하다가 마음이 오면 확 움직여요', like: '자기 일에 진심인 사람' },
    사: { rel: '말이 잘 통하고 재치 있는 편', pace: '대화가 재밌으면 답장이 빨라져요', like: '티키타카가 되는 사람' },
    오: { rel: '표현이 뜨겁고 속도가 빠른 편', pace: '좋으면 바로 보자고 해요', like: '내 속도를 따라올 수 있는 사람' },
    미: { rel: '온순해 보이지만 취향이 또렷한 편', pace: '기분이 좋아야 말이 풀려요', like: '내 취향을 기억해주는 사람' },
    신: { rel: '분석적이고 장난기 있는 편', pace: '재밌는 게 있으면 언제든 답장해요', like: '같이 놀아줄 수 있는 사람' },
    유: { rel: '깔끔하고 기준이 또렷한 편', pace: '필요할 때 정확하게 연락해요', like: '약속을 잘 지키는 사람' },
    술: { rel: '의리 있고 책임감이 강한 편', pace: '용건이 있으면 꼭 답하고, 사적인 건 천천히예요', like: '믿을 수 있는 사람' },
    해: { rel: '마음이 넓고 감정이 깊은 편', pace: '편한 사람에게는 답장이 느려도 끊기지 않아요', like: '내 감정을 가볍게 넘기지 않는 사람' }
  };

  /* 연애할 때의 기본 결 */
  const ELEMENT_PLAIN = {
    목: {
      key: '자라나는 쪽',
      love: '관계가 자라나는 걸 좋아하고 표현도 자연스러운 편이에요. 대신 구속당하면 금방 시들어요.',
      avoid: '구속하는 말',
      inside: '좋아하는 방향으로 계속 자라나는 쪽이에요'
    },
    화: {
      key: '온도가 다 보이는 쪽',
      love: '호감을 숨기지 못해요. 좋으면 티가 나고, 식으면 온도가 확 떨어져요.',
      avoid: '무반응·식은 리액션',
      inside: '좋으면 확 밝아지고 싫으면 확 식는 쪽이에요'
    },
    토: {
      key: '쌓아가는 쪽',
      love: '천천히 쌓아가는 쪽이에요. 말보다 꾸준함으로 마음을 보여줘요.',
      avoid: '즉흥적인 일정 변경',
      inside: '한 번 정하면 오래 가는 쪽이에요'
    },
    금: {
      key: '선이 또렷한 쪽',
      love: '기준이 뚜렷하고 표현이 정확해요. 선을 긋는 듯한 말투는 마음이 없어서가 아니라 머릿속이 정리된 상태라서예요.',
      avoid: '재촉·연락 폭탄',
      inside: '기준에 맞으면 확실하게 대하는 쪽이에요'
    },
    수: {
      key: '속을 아끼는 쪽',
      love: '속을 잘 안 보여주고 상대가 먼저 다가오길 기다려요. 대신 한 번 깊어지면 오래가요.',
      avoid: '속마음 캐묻기·확답 요구',
      inside: '흐름을 보다가 한 번에 깊어지는 쪽이에요'
    }
  };

  /* 두 사람 사이의 기본 구도 — 화면에는 head/body만 */
  const SIPSUNG = {
    비견: {
      rel: '친구 같은 사이', tone: 2, initiative: 4,
      head: '편하고 말이 통하는 사이',
      body: '상대는 나를 "같은 편"으로 봐요. 어색함이 없고 대화가 잘 통하는데, 그 편안함이 설렘을 덮을 수 있어요. 관계를 바꾸려면 "친구"라는 기본값을 한 번 깨야 해요.'
    },
    겁재: {
      rel: '주도권이 오가는 사이', tone: 0, initiative: 3,
      head: '끌리는데 서로 눈치를 보는 사이',
      body: '상대도 나를 의식하고 있어요. 다만 서로 한 발씩 물러서며 눈치를 봐요. 한쪽이 먼저 밀면 다른 쪽이 받아주는 구도예요.'
    },
    식신: {
      rel: '마음이 편해지는 사이', tone: 5, initiative: 2,
      head: '상대가 나한테 마음을 놓는 사이',
      body: '상대는 나와 있으면 편하다고 느껴요. 이 편안함은 호감의 씨앗이지만, 그대로 두면 "좋은 사람"에서 멈춰요. 약간의 긴장을 섞어야 해요.'
    },
    상관: {
      rel: '재밌지만 말이 셀 수 있는 사이', tone: 6, initiative: 0,
      head: '대화는 재밌는데 가끔 선을 넘는 사이',
      body: '상대는 나한테 자극을 느껴요. 대화가 즐겁고 웃긴데, 한 번씩 선을 넘는 말에 상대가 조용해져요. 그 조용함이 신호예요.'
    },
    편재: {
      rel: '내가 먼저 챙기고 싶은 사이', tone: 4, initiative: 7,
      head: '내가 먼저 챙기고 싶어지는 사이',
      body: '상대에게서 "내 사람" 같은 느낌이 나요. 내가 챙기고 싶고 가까이 두고 싶은 마음이 강해지는 구도예요. 상대도 그걸 느껴요.'
    },
    정재: {
      rel: '믿음이 천천히 쌓이는 사이', tone: 5, initiative: 6,
      head: '현실적으로 잘 맞는 사이',
      body: '상대는 나를 안정적인 사람으로 봐요. 설렘보다 믿음이 먼저 쌓이는 구도라, 한 번 마음을 열면 오래가요.'
    },
    편관: {
      rel: '긴장되는데 자꾸 신경 쓰이는 사이', tone: 3, initiative: 1,
      head: '당길수록 가까워지는 사이',
      body: '상대는 나를 긴장시키는 존재예요. 밀당이 아니라 진짜로 눈치가 보이는 사이예요. 이 긴장은 끌림의 다른 이름이에요.'
    },
    정관: {
      rel: '존경이 좋아짐으로 바뀌는 사이', tone: 5, initiative: 2,
      head: '존경이 애정으로 바뀌는 사이',
      body: '상대는 나를 "제대로 된 사람"으로 봐요. 나도 잘 보이고 싶어지고, 상대도 나를 책임 있는 사람으로 봐요. 시간이 걸리지만 한 번 서면 단단해요.'
    },
    편인: {
      rel: '설명은 안 되는데 자꾸 생각나는 사이', tone: 3, initiative: 0,
      head: '묘하게 끌리는데 설명이 안 되는 사이',
      body: '상대는 나를 "왠지 모르게 신경 쓰이는 사람"으로 봐요. 대화가 깊어지는데 관계의 이름은 흐릿해요. 그 흐릿함을 오래 두면 편한 사람으로 굳어요.'
    },
    정인: {
      rel: '옆에 있으면 마음이 놓이는 사이', tone: 6, initiative: 5,
      head: '서로가 서로의 안식처인 사이',
      body: '상대는 나한테서 안심을 느껴요. 챙겨주고 이해받는 관계라 애정이 깊어지기 쉬워요. 다만 엄마와 아들 같은 구도로 굳지 않게 조심해요.'
    }
  };

  /* ---------------------------------------------------------
     3. 상황 진단 — 4문항 객관식
     --------------------------------------------------------- */
  const DIAG = [
    {
      key: 'contact', no: 1, title: '지금 접점', hint: '요즘 어디서, 얼마나 보는지',
      options: [
        { key: 'group',  label: '단톡·모임에서만 봄', temp: -4, prob: -8, tag: '모임에서만' },
        { key: 'daily',  label: '직장·학교에서 매일 봄', temp: 1, prob: 2, tag: '매일 마주침' },
        { key: 'dup',    label: '가끔 1:1로 만남', temp: 8, prob: 8, tag: '1:1 접점 있음' },
        { key: 'online', label: '거의 못 봄·온라인만', temp: -2, prob: -4, tag: '온라인만' }
      ]
    },
    {
      key: 'initiator', no: 2, title: '먼저 연락하는 쪽', hint: '최근 2주를 떠올려보면',
      options: [
        { key: 'theyFirst', label: '상대가 먼저 자주 옴', temp: 10, prob: 30, tag: '상대가 먼저' },
        { key: 'mutual',    label: '서로 번갈아 가며 옴', temp: 7, prob: 14, tag: '서로 트는 중' },
        { key: 'meFirst',   label: '내가 주로 먼저 함', temp: 1, prob: -10, tag: '내가 트는 쪽' },
        { key: 'fading',    label: '연락이 뜸하거나 끊김', temp: -8, prob: -18, tag: '연락 뜸함' }
      ]
    },
    {
      key: 'tension', no: 3, title: '대화·답장 텐션', hint: '답장의 길이보다 질문이 있는지',
      options: [
        { key: 'deep',   label: '질문 많고 길게 이어짐', temp: 10, prob: 10, tag: '대화가 깊음' },
        { key: 'polite', label: '무난하지만 예의는 있음', temp: 1, prob: 0, tag: '무난한 톤' },
        { key: 'dry',    label: '단답·느리거나 읽씹 잦음', temp: -8, prob: -12, tag: '단답 텐션' },
        { key: 'night',  label: '밤·주말에 사적인 얘기', temp: 8, prob: 8, tag: '사적인 시간대' }
      ]
    },
    {
      key: 'signal', no: 4, title: '현실 시그널·분위기', hint: '얼굴 볼 때 느낌',
      options: [
        { key: 'special', label: '유독 나만 챙기고 눈빛 다름', temp: 10, prob: 7, tag: '나만 다르게' },
        { key: 'same',    label: '남들이랑 똑같이 대함', temp: -3, prob: 0, tag: '모두에게 같은 톤' },
        { key: 'brake',   label: '선 긋거나 브레이크 느낌', temp: -9, prob: -6, tag: '브레이크 신호' },
        { key: 'unsure',  label: '아직 감이 안 잡힘', temp: 0, prob: 0, tag: '판단 유보' }
      ]
    }
  ];

  /* --- 문항 1: 접점 --- */
  const CONTACT_READ = {
    group: {
      short: '모임·단톡에서만 마주치는 접점',
      reason: '모임에서는 누구라도 "여럿 중 하나"로 행동해요. 그 자리의 다정함은 호감이어도 확신은 아니에요.',
      avoid: '모임 단톡에서 은근히 티 내기',
      week: '모임이 끝난 뒤 2차에서 10분만 단둘로 이야기해 보세요. 그 10분이 다음 초대를 만듭니다.',
      point: '모임이 끝난 뒤 1:1로 이어지는지가 진짜 신호예요.',
      check: '모임 밖에서 둘만 만난 적이 있는가'
    },
    daily: {
      short: '일상에서 매일 마주치는 접점',
      reason: '매일 보는 사이라 호감과 생활이 섞여 있어요. 익숙함이 설렘을 덮고 있는 상태라, 장소를 한 번 바꾸는 게 가장 빠른 신호예요.',
      avoid: '회사·학교 안에서만 만나기',
      week: '업무 동선 밖에서 5분을 만드세요. 커피, 점심, 퇴근길 한 정거장.',
      point: '일 얘기가 아닌 대화가 3분 이상 이어지면 신호예요.',
      check: '일·수업 밖 대화가 3분 이상 이어졌는가'
    },
    dup: {
      short: '둘만 만나는 자리가 이미 있는 접점',
      reason: '둘만 만나는 자리가 있다는 건 이미 "여럿 중 하나"는 지났다는 뜻이에요. 문제는 이 자리가 반복되는데 관계 이름이 안 정해진다는 쪽이에요.',
      avoid: '이미 만나는 자리를 당연하게 여기기',
      week: '지금 만나는 자리를 같은 장소에서 늘리지 말고, 한 번은 새로운 장소로 옮기세요. 장면이 바뀌면 대화도 바뀝니다.',
      point: '만남이 끝난 뒤 다음 약속을 누가 잡는지가 신호예요.',
      check: '다음 약속을 상대가 먼저 잡는가'
    },
    online: {
      short: '얼굴보다 화면으로 이어지는 접점',
      reason: '텍스트에서는 온도가 잘 올라가는데, 화면 밖 만남으로 넘어가야 진짜예요. 온라인의 텐션은 상대의 상상이 절반 섞여 있어요.',
      avoid: '연락만 늘리고 만날 약속은 안 잡기',
      week: '용건을 하나 만들어 30분만 만나세요. 오래 볼 필요 없어요. 짧게 보고 끊는 게 다음을 만듭니다.',
      point: '온라인에서 뜨거운데 만남 제안에 반응이 없는지가 신호예요.',
      check: '만나자는 제안에 날짜로 답하는가'
    }
  };

  /* --- 문항 2: 먼저 연락하는 쪽 --- */
  const INITIATOR_READ = {
    theyFirst: {
      reason: '먼저 연락이 자주 온다는 건 상대 쪽에 "보고 싶다"는 마음이 움직이고 있다는 뜻이에요. 이건 감정이 습관이 되기 전에 확인해야 해요.',
      probWhy: '지금은 상대가 먼저 오는 쪽이라 확률을 높게 잡았어요. 이 흐름은 내가 한 번 받아주는 것만으로도 유지돼요. 다만 늘 받기만 하면 상대는 "굳이?"를 느껴요.',
      avoid: '받기만 하고 먼저 트는 일은 절대 안 하기'
    },
    mutual: {
      reason: '연락이 번갈아 온다는 건 서로가 상대를 "내 사람 후보"로 생각하고 있다는 뜻이에요. 균형이 잡힌 구간은 관계가 실제로 움직일 수 있는 몇 안 되는 구간이에요.',
      probWhy: '연락이 번갈아 오가는 균형 구간이라, 내가 한 번 더 보내도 부담이 없는 상태예요.',
      avoid: '갑자기 텀을 길게 벌려 밀당하기'
    },
    meFirst: {
      reason: '내가 트는 쪽이라는 건 상대가 나를 피하는 게 아니라, 굳이 애쓸 필요를 못 느낀다는 뜻이에요. 여기서 더 보내면 상대는 편해지고 나는 지쳐요.',
      probWhy: '내가 트는 쪽이라 먼저 올 확률은 낮게 잡았어요. 이 구간은 확률을 올리는 것보다 한 번 비우는 게 약이에요.',
      avoid: '"왜 답장이 없어?" 같은 확인 연락'
    },
    fading: {
      reason: '뜸해진 이유는 두 가지예요. 진짜 바빠서(답장은 짧아도 질문은 있음), 아니면 온도를 스스로 조절하려고(답장은 길어도 질문은 없음). 이 차이가 다음 행동을 정해요.',
      probWhy: '연락이 뜸한 구간이라 먼저 올 확률은 낮아요. 이 구간은 확률보다 다시 이어질 계기가 중요해요.',
      avoid: '연락을 몰아서 한 번에 보내기'
    }
  };

  /* --- 문항 3: 대화·답장 텐션 --- */
  const TENSION_READ = {
    deep: {
      reason: '답장에 질문이 들어있다는 건 상대가 나와의 대화를 "이어가야 할 것"으로 여긴다는 뜻이에요. 길이보다 이게 진짜 신호예요.',
      probWhy: '대화가 길게 이어지는 건 상대가 나와 말할 때 에너지를 쓴다는 뜻이에요. 좋은 신호예요.',
      avoid: '답장을 하루씩 미루며 계산하기'
    },
    polite: {
      reason: '정중하고 무난한 답장은 안전한 거리에서 나오는 톤이에요. 나쁜 신호는 아니지만, 이 톤이 유지되면 "좋은 사람"에서 멈춰요.',
      probWhy: '답장이 무난한 건 아직 안전한 거리라는 뜻이에요. 여기서 질문을 하나 더 붙이면 온도가 올라가요.',
      avoid: '갑자기 과한 애정 표현'
    },
    dry: {
      reason: '단답·느린 답장은 두 얼굴이에요. 상대가 대화를 "처리"하고 있거나, 아니면 내가 길게 쓰는 걸 부담스러워하거나.',
      probWhy: '단답이 잦으면 확률은 낮게 잡히지만, 짧게 보내면 반응은 오히려 올라가요. 길게 쓰는 게 부담이라서요.',
      avoid: '긴 장문으로 감정 설명하기'
    },
    night: {
      reason: '밤·주말에 사적인 얘기가 나온다는 건 벽이 조금 내려간 상태예요. 대신 그 시간대의 대화는 다음 날 낮에 이어지는지로 진짜를 확인해요.',
      probWhy: '사적인 시간대에 대화가 열린다는 건 상대가 나를 "생활 밖 사람"으로 분류하지 않았다는 뜻이에요.',
      avoid: '밤 대화를 다음 날 아침까지 끌고 가기'
    }
  };

  /* --- 문항 4: 현실 시그널 --- */
  const SIGNAL_READ = {
    special: {
      tag: '나만 다르게',
      reason: '얼굴 볼 때 나만 다르게 대한다는 건 가장 값비싼 신호예요. 말이 아니라 태도에서 먼저 새는 게 호감이에요.',
      check: '여럿이 있을 때 시선이나 말이 나에게 오는가',
      avoid: '그 신호를 확인하려고 다른 사람한테 물어보기'
    },
    same: {
      tag: '모두에게 같은 톤',
      reason: '남들과 똑같이 대한다면 지금은 "여럿 중 하나"예요. 나쁜 신호는 아니지만, 확신의 근거도 아니에요.',
      check: '여럿 중 나에게만 하는 말이나 행동이 있는가',
      avoid: '상대를 시험하려고 다른 사람과 붙어 다니기'
    },
    brake: {
      tag: '브레이크 신호',
      reason: '선을 긋는 느낌이 있다면, 호감이 없어서보다 최근에 선을 넘었다고 느꼈을 때 나오는 반응인 경우가 많아요. 최근에 무슨 말을 했는지 돌아보세요.',
      check: '최근 대화에서 상대가 조용해진 지점이 있는가',
      avoid: '선을 넘은 지점을 캐물어 확인하기'
    },
    unsure: {
      tag: '판단 유보',
      reason: '아직 감이 안 잡히는 건 신호가 없어서가 아니라 접점이 얇아서일 수 있어요. 이 경우 감정보다 관찰 횟수를 늘리는 게 먼저예요.',
      check: '관찰할 수 있는 접점이 일주일에 두 번 이상인가',
      avoid: '정보가 부족한데 결론부터 내리기'
    }
  };

  /* --- 문항 2×3 조합: 지금 구간 --- */
  const PHASES = {
    theyFirst: {
      deep: { key: 'flow', name: '상대가 먼저 오고 대화도 길게 이어지는 구간',
        short: '상대가 이미 문을 열어둔 상태예요. 지금 남은 건 감정 확인이 아니라 만남으로 넘기는 일이에요.' },
      polite: { key: 'careful', name: '상대가 먼저 오는데 대화는 얌전한 구간',
        short: '먼저 오는 건 호감의 기본값인데, 대화가 얌전한 건 아직 조심하는 중이라는 뜻이에요.' },
      dry: { key: 'busy', name: '상대가 먼저 오는데 답장은 짧은 구간',
        short: '먼저 트는 사람이 답장을 짧게 하는 건 두 가지예요. 진짜 바쁘거나, 온도를 스스로 조절하거나.' },
      night: { key: 'nightflow', name: '상대가 먼저 오고 밤에 사적인 얘기까지 가는 구간',
        short: '낮보다 밤에 말이 길어지는 건, 감정이 올라오는 시간대에 나를 떠올린다는 뜻이에요.' }
    },
    mutual: {
      deep: { key: 'balanced', name: '서로 번갈아 트고 대화도 깊어지는 구간',
        short: '지금은 균형이 잡힌 구간이에요. 이 리듬을 깨는 건 속도가 아니라 방향이에요.' },
      polite: { key: 'politeflow', name: '서로 트는데 아직 예의선 안쪽인 구간',
        short: '서로 트는 힘이 있으니 접점은 충분해요. 남은 건 사적인 쪽으로 넘어가는 한 장면이에요.' },
      dry: { key: 'gap', name: '서로 트는데 텀이 벌어지는 구간',
        short: '연락은 오가는데 대화가 얇아지면, 관심이 식은 게 아니라 서로 할 말이 떨어지는 중이에요.' },
      night: { key: 'nightmutual', name: '서로 트고 밤에 사적인 얘기가 오가는 구간',
        short: '밤 대화가 이어지면 관계의 이름이 흐릿해지기 쉬워요. 흐릿함을 오래 두면 편한 사람으로 굳어요.' }
    },
    meFirst: {
      deep: { key: 'receiving', name: '내가 트는데 대화는 잘 받아주는 구간',
        short: '상대는 나를 피하지 않아요. 다만 "먼저 트는 사람"이 늘 나라는 게 문제예요.' },
      polite: { key: 'courtesy', name: '내가 트고 상대는 예의로 받는 구간',
        short: '답장이 정중한 건 호감이 아니라 예의일 수 있어요. 예의와 호감은 질문의 유무에서 갈려요.' },
      dry: { key: 'oneway', name: '내가 계속 트는데 단답으로 돌아오는 구간',
        short: '내가 트는 만큼 돌아오지 않는 구간이에요. 여기서 더 보내면 상대는 편해지고 나는 지쳐요.' },
      night: { key: 'mynight', name: '내가 트는데 밤에는 사적인 얘기가 열리는 구간',
        short: '밤에만 열리는 대화는 신호일 수도, 심심풀이일 수도 있어요. 갈리는 지점은 다음 날 낮이에요.' }
    },
    fading: {
      deep: { key: 'raredeep', name: '연락이 뜸한데 한 번 이어지면 길게 가는 구간',
        short: '빈도는 낮아도 밀도가 있는 구간이에요. 이 경우 문제는 마음이 아니라 생활 리듬이에요.' },
      polite: { key: 'cooling', name: '연락이 뜸하고 대화도 짧게 끝나는 구간',
        short: '빈도와 밀도가 같이 내려간 상태예요. 마음이 식는 곡선에서 자주 나오는 모양이에요.' },
      dry: { key: 'cut', name: '연락도 답장도 끊긴 구간',
        short: '관계가 끝난 게 아니라 온도가 꺼진 상태예요. 다시 이어지는 건 연락이 아니라 접점에서 시작해요.' },
      night: { key: 'nightonly', name: '평소엔 뜸한데 밤에만 이어지는 구간',
        short: '낮에는 없는데 밤에만 이어지는 연락은 애정보다 감정의 배출구에 가까울 때가 많아요.' }
    }
  };

  /* --- 조합별 핵심 판정 (위에서부터 먼저 맞는 것) --- */
  const FLAGS = [
    { key: 'hot', name: '거의 다 온 조합',
      when: (a) => a.initiator === 'theyFirst' && a.signal === 'special' && (a.tension === 'deep' || a.tension === 'night') && (a.contact === 'dup' || a.contact === 'daily'),
      text: '신호·빈도·접점이 셋 다 맞아요. 여기서 오래 끌면 오히려 "편한 사람"으로 굳어요. 지금 필요한 건 확인이 아니라 다음 장면이에요.' },
    { key: 'brake', name: '먼저 오는데 브레이크를 밟는 조합',
      when: (a) => a.initiator === 'theyFirst' && a.signal === 'brake',
      text: '먼저 연락은 오는데 얼굴 볼 때 거리가 안 좁혀지는 조합이에요. 이건 호감이 아니라 "편한 사람"으로 유지하려는 신호일 수 있어요. 먼저 오는 빈도보다, 만났을 때 대화가 사적인 쪽으로 가는지를 보세요.' },
    { key: 'mefirst-special', name: '내가 트는데 나만 챙기는 조합',
      when: (a) => a.initiator === 'meFirst' && a.signal === 'special',
      text: '상대가 표현을 못 하는 타입일 가능성이 커요. 이 조합은 내가 한 번 물러났을 때 상대가 움직이는지로 판별돼요. 내가 계속 트면 상대는 영원히 기다려요.' },
    { key: 'oneway', name: '내가 트는데 단답으로 돌아오는 조합',
      when: (a) => a.initiator === 'meFirst' && a.tension === 'dry',
      text: '상대는 지금 대화를 "처리"하고 있어요. 여기서 길게 쓰면 부담, 안 쓰면 끊겨요. 짧고 구체적인 한 줄이 이 구간의 유일한 무기예요.' },
    { key: 'nightonly', name: '낮엔 없다가 밤에만 이어지는 조합',
      when: (a) => a.initiator === 'fading' && a.tension === 'night',
      text: '심심풀이인지 진짜인지는 다음 날 낮 연락으로 갈려요. 밤 대화만 계속되면 관계는 이름 없이 오래 끌려요.' },
    { key: 'group-oneway', name: '모임 안에서만 보고 연락은 내가 트는 조합',
      when: (a) => a.contact === 'group' && a.initiator === 'meFirst',
      text: '접점도 얇고 주도권도 내 쪽이라, 상대는 지금 "굳이 움직일 이유"를 못 느껴요. 감정보다 둘만 있을 자리를 먼저 만들어야 해요.' },
    { key: 'daily-same', name: '매일 보는데 남들과 똑같은 조합',
      when: (a) => a.contact === 'daily' && a.signal === 'same',
      text: '가장 흔한 함정이에요. 매일 보는 게 친밀감처럼 느껴지지만 상대에게는 그냥 일상이에요. 장소를 한 번 바꾸는 것만으로 이 조합은 흔들려요.' },
    { key: 'online-hot', name: '화면에선 뜨거운데 얼굴은 못 보는 조합',
      when: (a) => a.contact === 'online' && (a.tension === 'night' || a.tension === 'deep'),
      text: '텍스트 온도는 상대의 상상이 절반 섞여 있어요. 이 조합은 만남 제안 하나로 진짜가 드러나요.' },
    { key: 'balanced', name: '서로 트고 대화도 깊은 균형 조합',
      when: (a) => a.initiator === 'mutual' && a.tension === 'deep',
      text: '관계가 실제로 움직일 수 있는 구간이에요. 상대도 지금 계산 중이에요. 내가 방향을 먼저 정하면 상대가 따라와요.' },
    { key: 'mutual-night', name: '서로 트는데 밤에만 사적인 얘기가 오가는 조합',
      when: (a) => a.initiator === 'mutual' && a.tension === 'night',
      text: '낮엔 무난한데 밤에만 대화가 깊어지는 조합이에요. 감정은 올라오는데 관계의 이름이 안 붙는 상태라, 다음 날 낮에 이어지는 대화가 진짜 신호예요.' },
    { key: 'they-night', name: '상대가 먼저 오고 밤에만 마음이 열리는 조합',
      when: (a) => a.initiator === 'theyFirst' && a.tension === 'night',
      text: '상대가 먼저 오는데 사적인 얘기는 밤에만 나오는 조합이에요. 낮에 이 신호가 한 번이라도 이어지면 거의 확정이에요.' },
    { key: 'default', name: '아직 판이 안 짜인 조합',
      when: () => true,
      text: '신호가 한 방향으로 모이지 않아요. 지금은 해석보다 관찰이 먼저예요. 일주일만 신호를 세어보면 답이 나와요.' }
  ];

  /* --- 구간별 첫 문장 --- */
  const FIRST_LINE = {
    flow: '"다음 주에 시간 되면 한 시간만 보자. 네가 좋아하는 곳으로."',
    careful: '"지난번에 네가 한 말 계속 생각났어. 그거 더 듣고 싶어."',
    busy: '"바쁜 거 알아서 답장은 천천히 해도 돼. 이거 하나만 봐줘."',
    nightflow: '"어제 얘기 끊겨서 아쉬웠어. 오늘 낮에 이어서 하자."',
    balanced: '"요즘 네가 좋아하는 거 뭐야? 나도 하나 맞춰보고 싶어."',
    politeflow: '"이번엔 내가 골라볼게. 이번 주에 한 시간만."',
    gap: '"요즘 대화가 짧아진 것 같아서. 뭐에 빠져 있어?"',
    nightmutual: '"밤에 하던 얘기, 낮에 하면 더 재밌을 것 같아서."',
    receiving: '"이번엔 네가 생각날 때 알려줘. 나는 기다릴게."',
    courtesy: '"네가 좋아하는 거 하나만 추천해줘. 진짜 궁금해서."',
    oneway: '"바쁘면 답장 안 해도 돼. 그냥 생각나서."',
    mynight: '"어젯밤 얘기, 다음엔 낮에 마저 하자."',
    raredeep: '"바쁜 거 알겠어서. 시간 날 때 한 시간만 보자."',
    cooling: '"요즘 어떻게 지내? 별일 없으면 좋겠어서."',
    cut: '"오랜만에 생각나서. 잘 지내?"',
    nightonly: '"밤에만 얘기하는 게 아쉬워서. 낮에 잠깐 통화할래?"'
  };

  /* 연락이 잘 통하는 시간대 (계산용 — 화면 문구는 일상어) */
  const TIME_SLOT = {
    자: { time: '밤 10시~12시', why: '조용해질 때 마음이 깊어지는 편이라, 낮보다 밤에 답장이 길어져요.' },
    축: { time: '주말 오후 3시~5시', why: '주말 늦은 오후에 마음이 풀리는 편이에요. 약속 잡기 좋은 시간이에요.' },
    인: { time: '오전 9시~11시', why: '아침에 힘이 올라오는 편이라, 하루를 시작하며 연락하면 반응이 좋아요.' },
    묘: { time: '오전 10시~12시', why: '아침 햇살에 마음이 열리는 편이에요. 가벼운 안부가 잘 먹혀요.' },
    진: { time: '주말 오전 10시~12시', why: '주말 아침의 여유가 이 사람에게는 가장 편한 시간이에요.' },
    사: { time: '점심 12시~2시', why: '낮의 활기가 오르는 시간이라, 짧고 밝은 연락이 잘 통해요.' },
    오: { time: '낮 12시~2시', why: '한낮에 에너지가 가장 높은 편이라, 그때의 연락이 자연스러워요.' },
    미: { time: '주말 오후 2시~4시', why: '느긋한 주말 오후에 마음이 부드러워지는 편이에요.' },
    신: { time: '저녁 7시~9시', why: '하루를 정리하는 저녁에 마음이 열려요. 너무 늦으면 부담스러워해요.' },
    유: { time: '저녁 7시~10시', why: '저녁에 생각이 또렷해지는 편이라, 그때 말이 잘 정리돼요.' },
    술: { time: '주말 저녁 6시~9시', why: '주말 저녁, 편한 옷차림의 대화에서 마음이 풀려요.' },
    해: { time: '밤 9시~11시', why: '밤에 생각이 깊어지는 편이라, 감정적인 말이 그 시간에 잘 통해요.' }
  };
  /* ---------------------------------------------------------
     4. MBTI 데이터 (말투·표현 방식)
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
     4. 유틸
     --------------------------------------------------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 받침 유무로 조사를 골라요 (한글 기준) */
  function batchim(word) {
    const s = String(word == null ? '' : word).replace(/<[^>]*>/g, '').replace(/\s+$/, '');
    if (!s) return false;
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return /[0-9lmnr]$/i.test(s);
    return (c - 0xAC00) % 28 !== 0;
  }
  function copula(word) { return batchim(word) ? '이에요' : '예요'; }
  function part(word, withB, withoutB) { return batchim(word) ? withB : withoutB; }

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

  /* ---------------------------------------------------------
     음력 → 양력 변환
     한국천문연구원(KASI) 음양력 데이터 1900~2050.
     LUNAR_DATA[y-1900] = (윤달번호<<12) | 12개월 큰달 비트 | (윤달 큰달<<16)
     검증: 1940~2015 음력 2,820개 날짜를 KASI 기준 라이브러리와 양방향 대조(불일치 0건)
     --------------------------------------------------------- */
  const LUNAR_BASE = 1900;
  const LUNAR_LAST = 2050;
  const LUNAR_DATA = [
    0x084bd, 0x004ae, 0x00a57, 0x0554d, 0x00d26, 0x00d95, 0x14655, 0x0056a,
    0x009ad, 0x0255d, 0x004ae, 0x06a5b, 0x00a4d, 0x00d25, 0x05da9, 0x00b55,
    0x0056a, 0x02ada, 0x0095d, 0x074bb, 0x0049b, 0x00a4b, 0x05b4b, 0x006a9,
    0x00ad4, 0x04bb5, 0x002b6, 0x0095b, 0x02537, 0x00497, 0x06656, 0x00e4a,
    0x00ea5, 0x156a9, 0x005b5, 0x002b6, 0x138ae, 0x0092e, 0x17c8d, 0x00c95,
    0x00d4a, 0x16d8a, 0x00b69, 0x0056d, 0x1425b, 0x0025d, 0x0092d, 0x02d2b,
    0x00a95, 0x07d55, 0x00b4a, 0x00b55, 0x15555, 0x004db, 0x0025b, 0x13857,
    0x0052b, 0x08a9b, 0x00695, 0x006aa, 0x06aea, 0x00ab5, 0x004b6, 0x04aae,
    0x00a57, 0x00527, 0x03726, 0x00d95, 0x076b5, 0x0056a, 0x009ad, 0x054dd,
    0x004ae, 0x00a4e, 0x04d4d, 0x00d25, 0x08d59, 0x00b54, 0x00d6a, 0x1695a,
    0x0095b, 0x0049b, 0x04a9b, 0x00a4b, 0x0ab27, 0x006a5, 0x006d4, 0x06b75,
    0x002b6, 0x0095b, 0x054b7, 0x00497, 0x0064b, 0x0374a, 0x00ea5, 0x086d9,
    0x005ad, 0x002b6, 0x0596e, 0x0092e, 0x00c96, 0x04e95, 0x00d4a, 0x00da5,
    0x02755, 0x0056c, 0x07abb, 0x0025d, 0x0092d, 0x05cab, 0x00a95, 0x00b4a,
    0x13b4a, 0x00b55, 0x0955d, 0x004ba, 0x00a5b, 0x05557, 0x0052b, 0x00a95,
    0x04b95, 0x006aa, 0x00ad5, 0x026b5, 0x004b6, 0x06a6e, 0x00a57, 0x00527,
    0x056a6, 0x00d93, 0x005aa, 0x03b6a, 0x0096d, 0x0b4af, 0x004ae, 0x00a4d,
    0x16d0d, 0x00d25, 0x00d52, 0x05dd4, 0x00b6a, 0x0096d, 0x0255b, 0x0049b,
    0x07a57, 0x00a4b, 0x00b25, 0x15b25, 0x006d4, 0x00ada, 0x138b6
  ];
  /* 음력 1900-01-01 = 양력 1900-01-31 (JDN 2415051) */
  const LUNAR_ANCHOR_JDN = 2415051;

  function jdnOf(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const yy = y + 4800 - a;
    const mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function fromJdn(j) {
    const a = j + 32044;
    const b = Math.floor((4 * a + 3) / 146097);
    const c = a - Math.floor(146097 * b / 4);
    const dd = Math.floor((4 * c + 3) / 1461);
    const e = c - Math.floor(1461 * dd / 4);
    const mp = Math.floor((5 * e + 2) / 153);
    return {
      d: e - Math.floor((153 * mp + 2) / 5) + 1,
      m: mp + 3 - 12 * Math.floor(mp / 10),
      y: 100 * b + dd - 4800 + Math.floor(mp / 10)
    };
  }

  function lunarInfo(y) {
    if (!(y >= LUNAR_BASE && y <= LUNAR_LAST)) return null;
    const v = LUNAR_DATA[y - LUNAR_BASE];
    return { leap: (v >> 12) & 0xF, bits: v & 0xFFF, leapBig: ((v >> 16) & 1) === 1 };
  }

  /* 그 해 그 달의 날수. 0이면 그 달이 없음(윤달 미존재) */
  function lunarMonthDays(y, m, isLeap) {
    const info = lunarInfo(y);
    if (!info) return 0;
    if (isLeap) return info.leap === m ? (info.leapBig ? 30 : 29) : 0;
    if (m < 1 || m > 12) return 0;
    return ((info.bits >> (12 - m)) & 1) ? 30 : 29;
  }

  function lunarYearDays(y) {
    const info = lunarInfo(y);
    if (!info) return 0;
    let n = 0;
    for (let m = 1; m <= 12; m++) n += lunarMonthDays(y, m, false);
    if (info.leap) n += lunarMonthDays(y, info.leap, true);
    return n;
  }

  /* 음력 → 양력. 없는 날짜면 null */
  function lunarToSolar(y, m, d, isLeap) {
    const info = lunarInfo(y);
    if (!info) return null;
    const max = lunarMonthDays(y, m, isLeap);
    if (!max || d < 1 || d > max) return null;
    let days = 0;
    for (let yy = LUNAR_BASE; yy < y; yy++) days += lunarYearDays(yy);
    for (let mm = 1; mm < m; mm++) {
      days += lunarMonthDays(y, mm, false);
      if (info.leap === mm) days += lunarMonthDays(y, mm, true);
    }
    if (isLeap) days += lunarMonthDays(y, m, false);
    days += d - 1;
    return fromJdn(LUNAR_ANCHOR_JDN + days);
  }

  /* 양력 → 음력 (입력 확인용) */
  function solarToLunar(sy, sm, sd) {
    let j = jdnOf(sy, sm, sd) - LUNAR_ANCHOR_JDN;
    if (j < 0) return null;
    let y = LUNAR_BASE;
    while (y <= LUNAR_LAST) {
      const n = lunarYearDays(y);
      if (j < n) break;
      j -= n; y += 1;
    }
    if (y > LUNAR_LAST) return null;
    const info = lunarInfo(y);
    let m = 1, isLeap = false;
    for (;;) {
      const dc = lunarMonthDays(y, m, false);
      if (j < dc) break;
      j -= dc;
      if (info.leap === m) {
        const lc = lunarMonthDays(y, m, true);
        if (j < lc) { isLeap = true; break; }
        j -= lc;
      }
      m += 1;
    }
    return { y: y, m: m, d: j + 1, isLeap: isLeap };
  }

  const CAL_LABEL = { solar: '양력', lunar: '음력', leap: '음력(윤달)' };
  const SEX_LABEL = { f: '여자', m: '남자' };

  /* 입력 날짜를 양력으로 확정. 실패 이유를 함께 돌려줘요 */
  function resolveDate(y, m, d, cal) {
    if (cal === 'solar') {
      const dt = new Date(y, m - 1, d);
      if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
        return { ok: false, reason: 'no-such-date' };
      }
      return { ok: true, solar: { y: y, m: m, d: d } };
    }
    const isLeap = cal === 'leap';
    const s = lunarToSolar(y, m, d, isLeap);
    if (!s) {
      const info = lunarInfo(y);
      const hasLeap = !!(info && info.leap);
      let why = 'no-lunar-day';
      if (isLeap && !hasLeap) why = 'no-leap-year';
      else if (isLeap && hasLeap && info.leap !== m) why = 'other-leap-month';
      return { ok: false, reason: why, leapMonth: hasLeap ? info.leap : 0 };
    }
    return { ok: true, solar: s, lunar: { y: y, m: m, d: d, isLeap: isLeap } };
  }

  function lunarLabel(l) {
    if (!l) return '';
    return l.m + '월 ' + l.d + '일' + (l.isLeap ? '(윤달)' : '');
  }

  function computePerson(input) {
    const cal = input.cal || 'solar';
    const rd = resolveDate(input.y, input.m, input.d, cal);
    const solar = rd.ok ? rd.solar : { y: input.y, m: input.m, d: input.d };
    const yi = dayPillarIndex(solar.y, solar.m, solar.d);
    const dayStem = STEMS[yi % 10];
    const dayBranch = BRANCHES[yi % 12];
    // 년주: 입춘(2/4경) 기준 간이 보정 — 양력 날짜로 판단해요
    let yYear = solar.y;
    if (solar.m < 2 || (solar.m === 2 && solar.d < 4)) yYear -= 1;
    const yearStem = STEMS[(((yYear - 4) % 10) + 10) % 10];
    const yearBranch = BRANCHES[(((yYear - 4) % 12) + 12) % 12];

    const counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    [yearStem, yearBranch, dayStem, dayBranch].forEach((x) => { counts[x.el] += 1; });
    let strong = ELS[0], weak = ELS[0];
    ELS.forEach((el) => {
      if (counts[el] > counts[strong]) strong = el;
      if (counts[el] < counts[weak]) weak = el;
    });

    const lunar = rd.lunar || solarToLunar(solar.y, solar.m, solar.d);

    return {
      y: solar.y, m: solar.m, d: solar.d,
      solar: solar,
      lunar: lunar,
      cal: cal,
      sex: input.sex || null,
      mbti: input.mbti || null,
      dayStem, dayBranch, yearStem, yearBranch,
      ilju: dayStem.ko + dayBranch.ko,
      iljuHan: dayStem.han + dayBranch.han,
      counts, strong, weak,
      emptyEls: ELS.filter((el) => counts[el] === 0),
      dateLabel: solar.y + '.' + String(solar.m).padStart(2, '0') + '.' + String(solar.d).padStart(2, '0'),
      inputLabel: cal === 'solar'
        ? '양력 ' + solar.y + '.' + String(solar.m).padStart(2, '0') + '.' + String(solar.d).padStart(2, '0')
        : '음력 ' + lunarLabel(lunar) + ' → 양력 ' + solar.y + '.' + String(solar.m).padStart(2, '0') + '.' + String(solar.d).padStart(2, '0')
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


  /* ---------------------------------------------------------
     5. MBTI를 일상어로 — 겉모습과 다가가는 방식
     --------------------------------------------------------- */
  const MBTI_BLEND = {
    ISTJ: { short: '표정 변화가 적고 말이 사실 위주인', move: '말보다 약속과 행동으로 다가가요',
      unlock: '한 번 약속을 지키고 나를 인정해주는 것', lock: '눈치 테스트와 밀당' },
    ISFJ: { short: '조용한데 챙길 건 다 챙기는', move: '챙기는 걸로 말을 대신해요',
      unlock: '챙긴 걸 알아봐 주는 것', lock: '고마움을 말로 안 해주는 것' },
    INFJ: { short: '다정한데 사람을 오래 관찰하는', move: '깊은 대화 한 번으로 마음을 열어요',
      unlock: '내 속얘기를 먼저 꺼내는 것', lock: '가벼운 놀림만 계속하는 것' },
    INTJ: { short: '무심하고 말이 짧아 관심 없어 보이는', move: '이미 그려둔 계획 안에 나를 넣어요',
      unlock: '내 생각을 논리로 맞받아치는 것', lock: '감정으로 압박하고 계획을 자꾸 바꾸는 것' },
    ISTP: { short: '말이 없고 리액션이 적은', move: '필요한 순간에 정확히 나타나요',
      unlock: '같이 뭘 해보자고 하는 것', lock: '대화를 억지로 길게 끄는 것' },
    ISFP: { short: '순하고 표현은 적은데 감정은 안에서 큰', move: '분위기와 취향으로 다가가요',
      unlock: '같은 음악·장소를 좋아한다고 말해주는 것', lock: '말로 몰아붙이는 것' },
    INFP: { short: '조용하고 혼자 있는 걸 좋아해 보이는', move: '자기 세계를 살짝 보여줘요',
      unlock: '그 세계를 진짜 궁금해하는 것', lock: '현실적인 잔소리' },
    INTP: { short: '관심 없어 보이고 리액션이 늦은', move: '궁금한 게 생기면 갑자기 질문을 던져요',
      unlock: '이상한 질문에 진지하게 답하는 것', lock: '감정 소모전' },
    ESTP: { short: '밝고 말이 빠르고 스킨십이 자연스러운', move: '지금 당장 뭘 하자고 끌고 가요',
      unlock: '같이 몸을 움직이는 걸 하는 것', lock: '계획만 세우고 안 움직이는 것' },
    ESFP: { short: '누구에게나 밝고 다정해 보이는', move: '웃기고 편하게 만들어 스며들어요',
      unlock: '같이 웃어주는 것', lock: '분위기를 무겁게 만드는 것' },
    ENFP: { short: '반갑고 말이 많고 감정이 다 보이는', move: '먼저 말 붙이고 하루에도 몇 번 연락해요',
      unlock: '그 에너지를 재밌게 받아주는 것', lock: '훈수와 무반응' },
    ENTP: { short: '재밌고 말이 세고 논리가 빠른', move: '놀리면서 대화로 들어와요',
      unlock: '말로 받아치며 같이 노는 것', lock: '감정적으로 받아들이는 것' },
    ESTJ: { short: '추진력 있고 말이 단호한', move: '계획을 정해서 끌고 가요',
      unlock: '일 처리를 인정해주는 것', lock: '말을 자꾸 번복하는 것' },
    ESFJ: { short: '누구에게나 다정하고 챙김이 많은', move: '먼저 챙기고 먼저 물어봐요',
      unlock: '고맙다고 말해주는 것', lock: '답장이 없는 것' },
    ENFJ: { short: '다정하고 사람을 편하게 만드는', move: '내 가능성을 말해주며 끌어줘요',
      unlock: '내가 성장하려는 모습을 보여주는 것', lock: '냉소와 무시' },
    ENTJ: { short: '자신 있고 말이 직선적인', move: '시간을 내고 계획에 나를 넣어요',
      unlock: '내 목표를 또렷하게 말하는 것', lock: '결정을 미루는 것' }
  };

  /* MBTI 두 개를 비교 — 문장은 전부 일상어 */
  function mbtiChemistry(a, b) {
    if (!a || !b) return { known: false, score: 57, notes: [], pair: '' };
    let s = 48;
    const out = [];
    if (a[0] !== b[0]) { s += 7; out.push('에너지 방향이 반대라 서로가 신선해 보여요'); }
    else if (a[0] === 'E') { s += 3; out.push('둘 다 밖으로 나가는 편이라 만나면 텐션이 올라가요'); }
    else { s += 2; out.push('둘 다 조용한 편이라 먼저 말을 트는 쪽이 필요해요'); }

    if (a[1] === b[1]) {
      s += 12;
      out.push(a[1] === 'N' ? '같은 방식으로 생각해서 말이 잘 통해요' : '현실 감각이 비슷해서 일상을 맞추기 쉬워요');
    } else {
      s += 1;
      out.push('한 명은 큰 그림, 한 명은 현실 디테일 — 서로 통역이 필요한 대신 없던 걸 채워줘요');
    }

    if (a[2] === b[2]) {
      s += 8;
      out.push(a[2] === 'T' ? '둘 다 이성적으로 말해서 애정 표현을 말로 해야 전달돼요' : '둘 다 감정형이라 서운함은 바로 말로 풀어야 해요');
    } else {
      s += 2;
      out.push('한 명은 해결을, 한 명은 공감을 원해요');
    }

    if (a[3] === b[3]) {
      s += 5;
      out.push(a[3] === 'J' ? '둘 다 계획형이라 약속이 잘 지켜져요' : '둘 다 즉흥형이라 편하지만 계획은 아무도 안 세워요');
    } else {
      s += 3;
      out.push('계획형과 즉흥형 — 시간 약속에서만 규칙을 정하면 편해요');
    }

    return { known: true, score: s, notes: out, pair: out.slice(0, 2).join('. ') + '.' };
  }

  /* ---------------------------------------------------------
     6. 두 사람 사이의 결 — 역시 일상어로
     --------------------------------------------------------- */
  const YUKHAP = [['자', '축'], ['인', '해'], ['묘', '술'], ['진', '유'], ['사', '신'], ['오', '미']];
  const SAMHAP = [['인', '오', '술'], ['해', '묘', '미'], ['신', '자', '진'], ['사', '유', '축']];
  const CHUNG = [['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해']];
  const HYEONG = [['인', '사'], ['사', '신'], ['자', '묘'], ['축', '술'], ['술', '미']];

  function branchRelation(a, b) {
    const p = [a.ko, b.ko];
    const has = (list) => list.some((pair) => (pair[0] === p[0] && pair[1] === p[1]) || (pair[0] === p[1] && pair[1] === p[0]));
    if (p[0] === p[1]) {
      return { type: '동일', score: 2, name: '닮아서 편한 사이',
        short: '닮아서 설명이 필요 없는 사이',
        pull: '말을 안 해도 통하는 편안함이 있어요. 처음부터 어색함이 적어요.',
        rub: '너무 닮아서 서로 부족한 걸 채워주지는 못해요. 시간이 지나면 자극이 모자랄 수 있어요.',
        mood: '같이 있으면 편한데, 설렘은 천천히 오는 쪽이에요.' };
    }
    if (has(YUKHAP)) {
      return { type: '육합', score: 8, name: '손발이 척척 맞는 사이',
        short: '처음부터 말이 통하는 사이',
        pull: '설명하기 어려운 편안함과 끌림이 같이 와요. 대화가 자연스럽게 이어져요.',
        rub: '너무 빨리 가까워져서 서로를 당연하게 여기기 쉬워요.',
        mood: '둘만 있으면 자연스럽게 붙어 있게 되는 분위기예요.' };
    }
    if (SAMHAP.some((g) => g.indexOf(p[0]) > -1 && g.indexOf(p[1]) > -1)) {
      return { type: '삼합', score: 6, name: '좋아하는 게 비슷한 사이',
        short: '취향과 생활 리듬이 겹치는 사이',
        pull: '좋아하는 것과 생활 리듬이 비슷해서 같이 있어도 피로가 적어요.',
        rub: '자극이 적어서 설렘이 천천히 데워져요. 친구로 오래 지내다 시작하는 쪽이에요.',
        mood: '친구처럼 시작해서 어느새 가까워지는 분위기예요.' };
    }
    if (has(CHUNG)) {
      return { type: '충', score: -7, name: '끌림이 센 대신 부딪히기 쉬운 사이',
        short: '끌림과 마찰이 같이 오는 사이',
        pull: '끌림이 강해서 자꾸 생각나요. 이 사람 앞에서만 감정이 크게 움직여요.',
        rub: '사소한 말투에 크게 흔들려요. 좋을 때는 확 가까워지고, 한마디에 확 멀어져요.',
        mood: '불꽃 같은 분위기예요. 재밌는데 피곤할 때도 있어요.' };
    }
    if (has(HYEONG)) {
      return { type: '형', score: -4, name: '가까울수록 예민해지는 사이',
        short: '가까울수록 말조심해야 하는 사이',
        pull: '은근히 서로를 신경 써요. 신경이 쓰이는 게 끌림으로 이어지는 구도예요.',
        rub: '가까워질수록 서로의 예민한 곳을 정확히 건드려요. 농담의 선을 넘으면 조용히 상해요.',
        mood: '가까운데 자주 톡톡 부딪히는 분위기예요.' };
    }
    return { type: '무난', score: 0, name: '담백하게 시작하는 사이',
      short: '기질적으로 밀고 당기는 힘은 약한 사이',
      pull: '특별한 밀고 당김 없이 담백해요. 그래서 오히려 편하게 시작할 수 있어요.',
      rub: '기질이 밀어주지 않으니, 관계를 만드는 건 결국 행동이에요.',
      mood: '처음엔 무던한데, 같이 있는 시간이 쌓이면서 온도가 정해지는 분위기예요.' };
  }

  /* 두 사람 기질이 서로 어떻게 맞물리는지 */
  const EL_GAP = { 목: '밀고 나가는', 화: '밝게 드러내는', 토: '차분히 쌓는', 금: '정확하게 자르는', 수: '조용히 깊어지는' };

  function elementFlow(meEl, youEl) {
    if (meEl === youEl) {
      return { type: '비화', dir: 'same', score: 4, name: '닮은 결',
        pull: '둘 다 ' + ELEMENT_PLAIN[meEl].key + '이라 설명을 안 해도 리듬이 맞아요. 처음 만났을 때 어색함이 적은 쪽이에요.',
        push: '닮은 결은 서로 부족한 걸 채워주지 못해서, 시간이 지나면 자극이 모자랄 수 있어요.' };
    }
    if (GEN[meEl] === youEl) {
      return { type: '상생', dir: 'me2you', score: 9, name: '내가 채워주는 쪽',
        pull: '내 쪽이 상대를 편하게 키워주는 구도예요. 상대는 나랑 있으면 이상하게 마음이 놓이고 힘이 나요.',
        push: '주는 쪽이 늘 나로 고정되면 어느 순간 내가 지쳐요. 상대는 그게 당연해지기 쉬워요.' };
    }
    if (GEN[youEl] === meEl) {
      return { type: '상생', dir: 'you2me', score: 8, name: '상대가 나를 채워주는 쪽',
        pull: '상대가 내 빈 곳을 채워주는 구도예요. 그래서 자꾸 생각나고 끌리는 쪽이 나예요.',
        push: '받는 쪽이 당연해지면 상대가 먼저 지쳐요. 고마움을 말로 꺼내야 오래가요.' };
    }
    if (CTL[meEl] === youEl) {
      return { type: '상극', dir: 'me2you', score: -5, name: '내가 눌러버리는 쪽',
        pull: '내가 리드하는 긴장감이 있어요. 내가 움직이면 관계가 움직여요.',
        push: '내 말이 상대에게는 압박으로 들려요. 세게 밀수록 상대는 조용히 물러나요.' };
    }
    return { type: '상극', dir: 'you2me', score: -4, name: '상대에게 페이스가 흔들리는 쪽',
      pull: '이 사람 앞에서만 페이스가 흐트러져요. 그게 끌림으로 느껴지기도 해요.',
      push: '상대 리듬에 끌려다니면 나만 지쳐요. 내 속도를 한 번은 말로 세워둬야 해요.' };
  }

  /* 기본 케미 등급 — 어려운 말 대신 */
  const BASE_GRADES = [
    { min: 78, name: '아주 잘 맞는 조합',
      note: '타고난 기질도 MBTI도 같은 쪽을 가리켜요. 남은 건 확인이 아니라 다음 장면이에요.' },
    { min: 66, name: '잘 맞는데 온도차가 있는 조합',
      note: '기본은 좋은데 속도가 달라요. 누가 먼저 데우느냐가 관건이에요.' },
    { min: 54, name: '무난하게 맞춰가는 조합',
      note: '기질이 밀어주지도 막지도 않아요. 행동이 점수를 다 만드는 조합이에요.' },
    { min: 42, name: '부딪히면서 맞추는 조합',
      note: '끌림과 마찰이 같이 있어요. 말투 하나가 관계를 크게 흔들어요.' },
    { min: 0, name: '지금은 서로 다른 언어를 쓰는 조합',
      note: '기본값은 낮지만 이건 결정이 아니에요. 접점이 늘면 점수는 바뀌어요.' }
  ];

  function baseCompat(me, you, meType, youType, sip, rel, chem, flow) {
    let score = 56 + rel.score * 1.4 + sip.tone * 1.5 + flow.score * 0.95;
    const fills = ELS.filter((el) => me.counts[el] === 0 && you.counts[el] > 0);
    score += Math.min(2, fills.length) * 2.2;
    score += chem.known ? (chem.score - 55) * 0.28 : 1.5;
    score = Math.round(clamp(score, 18, 96));
    const grade = BASE_GRADES.find((g) => score >= g.min) || BASE_GRADES[BASE_GRADES.length - 1];
    return { score: score, grade: grade, fills: fills, known: chem.known };
  }

  /* ---------------------------------------------------------
     7. 지금 상황 판정 — 기본 케미 위에 4문항을 얹어서
     --------------------------------------------------------- */
  function realityIndex(diag) {
    return Math.round(clamp(50 + diag.tempMod * 1.15, 12, 96));
  }

  function integrate(base, diag, me, you, sip, rel, flow, reality) {
    const a = diag.answers;
    const gap = base.score - reality;
    const signalGood = a.signal === 'special' || a.tension === 'deep' || a.initiator === 'theyFirst';
    const breakish = a.signal === 'brake' || a.tension === 'dry' || a.initiator === 'fading';
    const thin = a.contact === 'group' || a.contact === 'online';
    const yb = you.mbti ? MBTI_BLEND[you.mbti] : null;
    const el = ELEMENT_PLAIN[you.dayStem.el];
    const lockWord = yb ? yb.lock : el.avoid;
    const unlockWord = yb ? yb.unlock : el.avoid + ' 대신 편하게 해주는 것';
    const frict = rel.type === '충' || rel.type === '형';
    const slowType = you.mbti ? (you.mbti[2] === 'T' || you.mbti[0] === 'I') : (you.dayStem.el === '금' || you.dayStem.el === '수' || you.dayStem.el === '토');

    let key, badge, read, why;

    if (base.score >= 62 && reality <= 46) {
      key = 'brake';
      badge = '케미는 좋은데 지금은 브레이크';
      read = '타고난 기질로 보면 두 사람 케미는 <b>' + base.score + '°</b>인데, 지금 보이는 신호는 <b>' + reality + '°</b>예요. ' +
        (slowType ? '그 사람은 확신이 서기 전까지 머릿속에서만 정리하는 편이라,' : '마음이 있어도 표현하기 전에 한 번 더 재는 편이라,') +
        ' 지금의 거리감은 마음이 식은 게 아니라 <b>결정 전 정지</b>에 가까워요.';
      why = '이 거리감은 감정이 아니라 <b>' + esc(lockWord) + '</b> 쪽에서 와요. 케미가 좋다는 건 재료가 있다는 뜻이고, 브레이크가 걸렸다는 건 그 사람이 아직 확신을 못 얻었다는 뜻이에요.';
    } else if (frict && !signalGood && reality >= 38) {
      key = 'friction';
      badge = '끌림과 마찰이 같이 있는 조합';
      read = '기본 케미 <b>' + esc(base.score) + '°</b>인데 두 사람 사이에 <b>' + esc(rel.name) + '</b> 결이 있어요. 좋을 때는 빠르게 가까워지고, 말 한마디에 크게 흔들려요.';
      why = '기본 케미가 나쁘지 않아도 ' + esc(rel.rub);
    } else if (base.score >= 62 && thin) {
      key = 'timing';
      badge = '케미 · 타이밍만 남았어요';
      read = '기본 케미 <b>' + base.score + '°</b>, 지금 신호 <b>' + reality + '°</b> — 두 축이 같은 방향을 가리켜요. 남은 건 감정이 아니라 <b>단둘이 있을 장면</b>이에요. ' + esc(sip.head) + ' 쪽이라 ' + esc(sip.body.split('.')[0]) + '.';
      why = '신호는 이미 왔는데 접점이 얇아서 확인이 안 되는 상태예요. 여기서 감정을 더 확인하려 하면 오히려 <b>' + esc(lockWord) + '</b>' + part(lockWord, '을', '를') + ' 건드려요.';
    } else if (base.score >= 62 && signalGood) {
      key = 'aligned';
      badge = '케미와 지금 신호가 같은 방향';
      read = '기본 케미 <b>' + base.score + '°</b>와 지금 신호 <b>' + reality + '°</b>가 같은 방향을 가리켜요. ' + esc(sip.rel) + ' 구도에 신호까지 붙었으니, 이건 해석할 게 아니라 <b>다음 장면으로 넘길 타이밍</b>이에요.';
      why = '기본값과 현실이 일치하는 구간은 생각보다 드물어요. 여기서 오래 끌면 편한 사람으로 굴러요. 필요한 건 확인이 아니라 <b>' + esc(unlockWord) + '</b>이에요.';
    } else if (base.score >= 62) {
      key = 'quiet';
      badge = '케미는 좋은데 신호가 얌전';
      read = '기본 케미 <b>' + base.score + '°</b>는 좋은데 지금 신호가 <b>' + reality + '°</b>로 얌전해요. 나쁜 신호가 아니라 아직 <b>사적인 쪽으로 안 넘어간</b> 상태예요. ' + (yb ? yb.short + ' 쪽이라' : esc(el.key) + '이라') + ', 먼저 뭔가를 같이 해봐야 온도가 드러나요.';
      why = '이 조합은 신호가 없어서가 아니라 장면이 없어서 얌전한 거예요. 같은 자리에서 반복하면 온도가 안 올라가요.';
    } else if (reality >= 70) {
      key = 'heat';
      badge = '지금 신호가 케미보다 뜨거움';
      read = '기본 케미는 <b>' + base.score + '°</b>인데 지금 신호가 <b>' + reality + '°</b>예요. 기질은 세게 밀지 않는데 행동 신호가 먼저 뜨거워진 상태 — 끌림이 <b>현실에서 먼저 온</b> 경우예요. 이건 오히려 다루기 쉬워요. 감정은 이미 있는데 말투와 속도만 맞추면 돼요.';
      why = '기본 케미가 낮은 건 기질이 밀어주지 않는다는 뜻이지, 감정이 없다는 뜻이 아니에요. 지금은 <b>' + esc(unlockWord) + '</b>' + part(unlockWord, '이', '가') + ' 관계의 속도를 정하고 있어요.';
    } else if (base.score >= 50) {
      key = 'slow';
      badge = '천천히 데워지는 구조';
      read = '기본 케미 <b>' + base.score + '°</b>는 무난한데 지금 신호가 <b>' + reality + '°</b>로 낮아요. 세게 밀어주는 조합은 아니라서, 지금은 감정보다 <b>접점을 늘리는 구간</b>이에요.';
      why = '이 조합은 시작이 느린 대신 한 번 붙으면 잘 안 흔들려요. 지금 속도가 느린 게 문제가 아니라, 접점이 얇은 게 문제예요.';
    } else {
      key = 'cold';
      badge = '지금은 둘 다 낮음';
      read = '기본 케미 <b>' + base.score + '°</b>, 지금 신호 <b>' + reality + '°</b> — 지금은 두 축이 다 낮아요. 이건 "안 된다"가 아니라 <b>아직 재료가 없다</b>에 가까워요.';
      why = '기질이 밀어주지 않으면 MBTI와 행동이 전부를 만들어야 해요. 지금은 판정보다 관찰이 먼저예요.';
    }

    return { key: key, badge: badge, read: read, why: why, gap: gap, base: base.score, reality: reality };
  }

  /* ---------------------------------------------------------
     8. 분석
     --------------------------------------------------------- */
  function diagnose(answers) {
    const pick = {};
    const rows = [];
    let tempMod = 0, probMod = 0;
    DIAG.forEach((q) => {
      const o = q.options.find((x) => x.key === answers[q.key]) || q.options[0];
      pick[q.key] = o;
      tempMod += o.temp;
      probMod += o.prob;
      rows.push({ no: q.no, title: q.title, label: o.label, tag: o.tag });
    });
    const phase = (PHASES[pick.initiator.key] || PHASES.mutual)[pick.tension.key] || PHASES.mutual.deep;
    const keys = {};
    Object.keys(pick).forEach((k) => { keys[k] = pick[k].key; });
    const flag = FLAGS.find((f) => f.when(keys)) || FLAGS[FLAGS.length - 1];
    return {
      answers: keys, pick, rows, phase, flag, tempMod, probMod,
      contact: CONTACT_READ[pick.contact.key],
      initiator: INITIATOR_READ[pick.initiator.key],
      tension: TENSION_READ[pick.tension.key],
      signal: SIGNAL_READ[pick.signal.key]
    };
  }

  function pickAvoid(diag) {
    const a = diag.answers;
    if (a.signal === 'brake') return diag.signal.avoid;
    if (a.tension === 'dry') return diag.tension.avoid;
    if (a.initiator === 'meFirst' || a.initiator === 'fading') return diag.initiator.avoid;
    if (a.signal === 'special') return diag.signal.avoid;
    return diag.contact.avoid;
  }

  /* 그 사람 머릿속 — 관심 / 망설임 / 편함 3분할 */
  function mindShare(m) {
    const a = m.diag.answers;
    let into = 30, hes = 35, com = 35;

    if (a.initiator === 'theyFirst') { into += 26; com -= 6; hes -= 4; }
    else if (a.initiator === 'mutual') { into += 12; hes += 2; }
    else if (a.initiator === 'meFirst') { into += 4; com += 6; }
    else { into -= 12; hes += 4; com += 10; }

    if (a.tension === 'deep') { into += 14; com -= 6; }
    else if (a.tension === 'night') { into += 10; hes += 2; }
    else if (a.tension === 'polite') { into -= 4; hes += 8; }
    else { into -= 14; com += 12; }

    if (a.signal === 'special') { into += 18; com -= 8; }
    else if (a.signal === 'brake') { into -= 16; hes += 18; }
    else if (a.signal === 'same') { into -= 8; com += 10; }

    if (a.contact === 'dup') { into += 6; hes -= 2; }
    else if (a.contact === 'group') { into -= 6; com += 6; }
    else if (a.contact === 'online') { hes += 4; com += 2; }

    if (m.base.score >= 70) into += 8;
    else if (m.base.score <= 45) into -= 6;

    if (m.you.mbti && m.you.mbti[0] === 'E') into += 4;
    if (m.you.mbti && m.you.mbti[2] === 'T') hes += 2;

    into = Math.max(6, Math.round(into));
    hes = Math.max(6, Math.round(hes));
    com = Math.max(6, Math.round(com));

    const sum = into + hes + com;
    let pi = Math.round(into / sum * 100);
    let ph = Math.round(hes / sum * 100);
    let pc = 100 - pi - ph;
    if (pc < 4) { pc = 4; pi = Math.max(4, pi - 3); ph = 100 - pi - pc; }
    const top = (pi >= ph && pi >= pc) ? 'into' : (ph >= pc ? 'hes' : 'com');
    return { into: pi, hes: ph, com: pc, top: top };
  }

  function analyze(meIn, youIn, answers) {
    const me = computePerson(meIn);
    const you = computePerson(youIn);
    const diag = diagnose(answers || {});
    const sip = sipsungOf(me.dayStem, you.dayStem);
    const rel = branchRelation(me.dayBranch, you.dayBranch);
    const chem = mbtiChemistry(me.mbti, you.mbti);
    const flow = elementFlow(me.dayStem.el, you.dayStem.el);
    const meType = me.mbti ? MBTI_TYPES[me.mbti] : null;
    const youType = you.mbti ? MBTI_TYPES[you.mbti] : null;

    const base = baseCompat(me, you, meType, youType, sip, rel, chem, flow);
    const reality = realityIndex(diag);
    const judge = integrate(base, diag, me, you, sip, rel, flow, reality);

    const seed = hashStr([meIn.y, meIn.m, meIn.d, meIn.cal || 'solar',
      youIn.y, youIn.m, youIn.d, youIn.cal || 'solar',
      me.mbti || '-', you.mbti || '-',
      diag.answers.contact, diag.answers.initiator, diag.answers.tension, diag.answers.signal].join('|'));
    const jitter = (seed % 7) - 3;

    const temp = Math.round(clamp(base.score * 0.45 + reality * 0.45 + 7 + jitter, 24, 95));

    let probRaw = 18 + diag.probMod * 0.85 + (base.score - 50) * 0.35 + sip.initiative * 1.1 + jitter;
    probRaw += you.mbti ? (you.mbti[0] === 'E' ? 9 : 3) : 4;
    if (judge.key === 'brake') probRaw -= 4;
    const prob = Math.round(clamp(probRaw, 14, 92));
    const replyBump = diag.answers.tension === 'deep' ? 6 : (diag.answers.tension === 'dry' ? -5 : 0);
    const reply = Math.round(clamp(prob + 11 + replyBump + (seed % 6), 22, 97));

    const model = {
      me: me, you: you, meType: meType, youType: youType,
      diag: diag, phase: diag.phase, sip: sip, rel: rel, chem: chem, flow: flow,
      base: base, judge: judge, reality: reality,
      seed: seed, temp: temp, prob: prob, reply: reply,
      title: pickTitle(you, youType, sip, rel, diag, seed),
      pairLabel: pairLabel(me, you),
      sameSex: me.sex === you.sex
    };
    model.mind = mindShare(model);
    model.verdict = verdictFor(model);
    return model;
  }

  function verdictFor(m) {
    const a = m.diag.answers;
    if (a.initiator === 'fading' && a.tension === 'dry') return '케미는 살아 있는데 지금 연락은 꺼져 있어요. 감정을 밀기보다 <b>접점을 새로 만드는 게</b> 먼저예요.';
    if (a.initiator === 'meFirst' && a.tension === 'dry') return '케미는 나쁘지 않은데, 지금은 내가 트는 만큼 돌아오지 않아요. 온도보다 <b>주도권</b>을 먼저 볼 때예요.';
    if (m.judge.key === 'brake') return '케미는 좋은데 지금은 브레이크가 걸렸어요. 마음이 식은 게 아니라 <b>아직 결정을 못 한</b> 상태예요.';
    if (m.judge.key === 'timing') return '케미도 좋고 신호도 맞아요. 남은 변수는 <b>타이밍</b>뿐이에요.';
    if (m.judge.key === 'aligned') return '케미도 신호도 같은 방향이에요. 지금은 읽을 때가 아니라 <b>다음 장면을 만들 때</b>예요.';
    if (m.judge.key === 'friction') return '끌림은 확실한데 말투에서 부딪히는 조합이에요. 지금은 감정보다 <b>속도 조절</b>이 먼저예요.';
    if (m.judge.key === 'slow') return '기본 케미는 무난한데 아직 온도가 안 올라온 구간이에요. 감정보다 <b>접점</b>이 먼저예요.';
    if (m.judge.key === 'heat') return '감정이 기질보다 먼저 뜨거워진 상태예요. 이미 있는 마음을 <b>속도만 맞추면</b> 돼요.';
    if (m.temp >= 55) return '호감은 있지만 아직 나로 확정되지 않은 <b>탐색 구간</b>이에요.';
    if (m.temp >= 40) return '호의와 호감 사이예요. 신호를 키우면 넘어올 수 있는 <b>온도</b>예요.';
    return '지금은 온도가 낮아요. 감정을 밀기보다 <b>접점을 새로 만드는 게</b> 먼저예요.';
  }

  function pickTitle(you, youType, sip, rel, diag, seed) {
    const code = you.mbti || '';
    const isI = code[0] === 'I';
    const isE = code[0] === 'E';
    const isN = code[1] === 'N';
    const isT = code[2] === 'T';
    const isF = code[2] === 'F';
    const a = diag.answers;

    const c = [
      { key: 'laststep', title: '문만 열면 되는 직전형', sub: '신호는 다 왔고 타이밍만 남음',
        score: (diag.flag.key === 'hot' ? 5 : 0) + (isE ? 1 : 0) },
      { key: 'brakelight', title: '가까운데 선이 보이는 형', sub: '호감과 거리 조절이 같이 있음',
        score: (a.signal === 'brake' ? 4 : 0) + (isI ? 1 : 0) },
      { key: 'nightlight', title: '밤에만 켜지는 불빛형', sub: '낮엔 조용, 밤엔 다정',
        score: (a.tension === 'night' ? 3 : 0) + ((a.initiator === 'fading' || a.initiator === 'meFirst') ? 2 : 0) },
      { key: 'faceless', title: '화면 너머 온도차형', sub: '텍스트는 뜨거운데 얼굴이 없음',
        score: (a.contact === 'online' ? 4 : 0) },
      { key: 'wall', title: '겉은 철벽, 속은 무장해제형', sub: '말은 퉁명, 신호는 다정',
        score: (isI ? 2 : 0) + (isT ? 1 : 0) + (['정관', '편관'].indexOf(sip.name) > -1 ? 2 : 0) + (a.signal === 'same' ? 1 : 0) },
      { key: 'spark', title: '티키타카 불꽃형', sub: '놀리다 보면 어느새 진심',
        score: (isE ? 2 : 0) + (['식신', '상관'].indexOf(sip.name) > -1 ? 2 : 0) + (a.tension === 'deep' ? 1 : 0) },
      { key: 'parallel', title: '말 안 해도 통하는 평행이론형', sub: '눈만 마주쳐도 아는 사이',
        score: (['육합', '삼합'].indexOf(rel.type) > -1 ? 3 : 0) + (isN ? 1 : 0) + (a.tension === 'deep' ? 1 : 0) },
      { key: 'tension', title: '밀당이 약이 되는 긴장감형', sub: '당길수록 가까워지는 사이',
        score: (sip.name === '편관' ? 3 : 0) + (rel.type === '충' ? 2 : 0) + (isT ? 1 : 0) },
      { key: 'haven', title: '서로가 서로의 안식처형', sub: '옆에 있으면 이상하게 편한',
        score: (['편인', '정인'].indexOf(sip.name) > -1 ? 3 : 0) + (isF ? 1 : 0) + (rel.type === '육합' ? 1 : 0) },
      { key: 'slow', title: '한 발씩 다가가는 온도차형', sub: '속도는 다르지만 방향은 같음',
        score: ((a.initiator === 'fading' || a.contact === 'group') ? 3 : 0) + (isI ? 1 : 0) },
      { key: 'edge', title: '친구에서 연인으로 넘어가는 경계형', sub: '지금이 그 선',
        score: ((a.contact === 'dup' || a.initiator === 'mutual') ? 2 : 0) + (sip.name === '비견' ? 2 : 0) }
    ];
    c.forEach((it) => { it.score += (hashStr(it.key + seed) % 100) / 1000; });
    c.sort((x, y) => y.score - x.score);
    return c[0];
  }

  function pairLabel(me, you) {
    const a = SEX_LABEL[me.sex] || '?', b = SEX_LABEL[you.sex] || '?';
    return a + ' × ' + b;
  }

  /* ---------------------------------------------------------
     9. 카드 1~4 문장 만들기
     --------------------------------------------------------- */

  /* 한 사람을 한 문장으로 */
  function personLine(p, who) {
    const sp = STEM_PLAIN[p.dayStem.ko];
    const bp = BRANCH_PLAIN[p.dayBranch.ko];
    const el = ELEMENT_PLAIN[p.dayStem.el];
    return '<b>' + who + '</b>' + part(who, '은', '는') + ' ' + esc(sp.face) + ' 관계에서는 ' + esc(bp.rel) + '이에요. 연애할 때는 ' + esc(el.love);
  }

  function mbtiLine(p, who) {
    if (!p.mbti) {
      return '<b>' + who + ' MBTI</b>는 안 넣으셨으니, 이 카드는 타고난 기질과 지금 고르신 상황만으로 읽었어요.';
    }
    const b = MBTI_BLEND[p.mbti];
    const t = MBTI_TYPES[p.mbti];
    return '<b>' + who + ' ' + p.mbti + ' ' + esc(t.nick) + '</b> — ' + esc(b.short) + ' 쪽이에요. 그래서 ' + esc(b.move) + '.';
  }

  /* 카드 ① 나랑 진짜 잘 맞는 사람일까? */
  function cardChem(m) {
    const you = m.you, me = m.me;
    const ybp = BRANCH_PLAIN[you.dayBranch.ko];
    const rel = m.rel, flow = m.flow;
    const yb = you.mbti ? MBTI_BLEND[you.mbti] : null;
    const mb = me.mbti ? MBTI_BLEND[me.mbti] : null;

    /* 왜 끌리는지 */
    const pullParts = [flow.pull];
    if (m.chem.known) pullParts.push(m.chem.notes[0] + '.');
    if (m.base.fills.length) {
      pullParts.push('내 쪽에 잘 없는 <b>' + esc(EL_GAP[m.base.fills[0]]) + ' 결</b>이 그 사람에게 있어서, 그게 자꾸 눈에 들어와요.');
    }

    /* 어디서 삐걱일까 */
    const rubParts = [flow.push, rel.rub];
    if (m.chem.known) {
      const meT = me.mbti ? me.mbti[2] : null;
      const youT = you.mbti ? you.mbti[2] : null;
      if (meT && youT && meT !== youT) {
        rubParts.push('한 명은 해결부터 하고 싶고, 한 명은 공감부터 받고 싶어 해요. 이때 "조언 말고 들어줘" 한마디가 절반을 해결해요.');
      }
    }

    /* 둘이 만나면 */
    const moodParts = [rel.mood];
    if (m.sip.initiative >= 5) moodParts.push('먼저 움직여주는 쪽이 상대라서, 가만히 있어도 흐름이 이어지는 편이에요.');
    else moodParts.push('상대가 먼저 움직이는 편은 아니라서, 내가 한 번 트면 관계가 움직여요.');
    if (yb) moodParts.push(esc(ybp.pace) + '. 그래서 만나면 ' + (you.mbti[0] === 'I' ? '조용하고 편안한 쪽' : '말이 많고 밝은 쪽') + '으로 흘러요.');

    const rows = [
      { n: '1', t: '왜 끌리는지', icon: '💗', body: pullParts,
        ev: '내 쪽은 <b>' + esc(ELEMENT_PLAIN[me.dayStem.el].key) + '</b>' + (mb ? ' + ' + me.mbti : '') + ', 그 사람은 <b>' + esc(ELEMENT_PLAIN[you.dayStem.el].key) + '</b>' + (yb ? ' + ' + you.mbti : '') + '이고 두 기질이 서로 맞물리는 방향이 달라서예요.' },
      { n: '2', t: '어디서 삐걱일 수 있는지', icon: '⚡', body: rubParts,
        ev: '두 사람 사이의 결이 <b>' + esc(rel.name) + '</b>' + (yb ? '이고, 그 사람은 <b>' + you.mbti + '</b>라서예요.' : part(rel.name, '이기', '기') + ' 때문이에요.') },
      { n: '3', t: '둘이 만나면 어떤 분위기인지', icon: '🫧', body: moodParts,
        ev: '두 사람 사이의 결이 <b>' + esc(rel.short) + '</b>이고, 지금 접점이 <b>' + esc(m.diag.pick.contact.label) + '</b>' + part(m.diag.pick.contact.label, '이라서예요.', '라서예요.') }
    ];

    let html = '<div class="chem-top">' +
      '<div class="chem-score"><b>' + m.base.score + '</b><span>°</span></div>' +
      '<div class="chem-grade"><b>' + esc(m.base.grade.name) + '</b><p>' + esc(m.base.grade.note) + '</p></div>' +
      '</div>' +
      '<div class="chem-bar"><i style="width:' + m.base.score + '%"></i></div>';

    rows.forEach((r) => {
      html += '<div class="blk">' +
        '<div class="blk-t"><span class="blk-no">' + r.n + '</span><b>' + r.icon + ' ' + r.t + '</b></div>' +
        r.body.filter(Boolean).map((p) => '<p class="blk-p">' + p + '</p>').join('') +
        '<p class="ev"><span>근거</span>' + r.ev + '</p>' +
        '</div>';
    });

    html += '<div class="blk two">' +
      '<p class="blk-p">' + personLine(me, '나') + '</p>' +
      '<p class="blk-p">' + personLine(you, '그 사람') + '</p>' +
      '<p class="ev"><span>근거</span>생년월일로 보는 타고난 기질이에요. 여기에 MBTI와 지금 상황을 같이 얹어서 읽었어요.</p>' +
      '</div>';

    return html;
  }

  /* 카드 ② 그 사람, 나한테 관심 있는 걸까? */
  function mindCopy(m) {
    const a = m.diag.answers;
    const you = m.you;
    const yb = you.mbti ? MBTI_BLEND[you.mbti] : null;
    const ybp = BRANCH_PLAIN[you.dayBranch.ko];
    const mbtiBit = yb ? ('<b>' + you.mbti + '</b>' + part(you.mbti, '이라', '라') + ' ' + esc(yb.short) + ' 쪽이고, ') : '';
    const sitBit = '지금 고르신 상황은 <b>‘' + esc(m.diag.pick.signal.label) + '’</b>' +
      (a.initiator === 'theyFirst' ? ', 연락은 <b>‘상대가 먼저 자주 옴’</b>' : a.initiator === 'mutual' ? ', 연락은 <b>‘서로 번갈아 가며 옴’</b>' : '') + '이에요.';

    if (m.mind.top === 'into') {
      return {
        label: '관심 있음',
        head: '그 사람, 지금 당신 쪽을 보고 있어요',
        body: '겉으로는 티를 안 내도, 안에서 마음이 움직이고 있는 상태예요. ' + mbtiBit + sitBit + ' 여기까지 겹치면 우연이 아니에요. ' +
          '이 사람은 ' + esc(ybp.rel) + '이라 마음이 생기면 ' + (a.tension === 'night' ? '특히 밤에 말이 길어지고, 낮에는 다시 조용해져요.' : '말보다 먼저 움직이는 쪽이에요.') ,
        senseHead: '당신 촉, 맞아요',
        sense: '“뭔가 있다”고 느낀 그 감각에 근거가 있어요. ' + esc(m.diag.initiator.reason) + ' ' + esc(m.diag.signal.reason)
      };
    }
    if (m.mind.top === 'hes') {
      return {
        label: '좋아하는데 망설이는 중',
        head: '좋아하는데, 아직 못 정하고 있어요',
        body: '마음이 없는 게 아니라 결정을 못 한 상태예요. ' + mbtiBit + sitBit + ' 이 사람은 ' + esc(ybp.rel) + '이라 ' +
          '마음이 있어도 표현하기 전에 한 번 더 재요. 그래서 겉으로 보면 무관심과 구분이 안 돼요.',
        senseHead: '당신 촉은 반쯤 맞아요',
        sense: '“좋아하는 것 같기도, 아닌 것 같기도 하다”는 느낌이 정확해요. ' + esc(m.diag.signal.reason) + ' 여기에 ' + esc(m.diag.initiator.reason)
      };
    }
    return {
      label: '편한 사람으로 보는 중',
      head: '지금은 편한 사람 쪽에 있어요',
      body: '이 사람 머릿속에서 당신은 “좋은 사람, 편한 사람”에 가까워요. ' + mbtiBit + sitBit + ' ' +
        '이 사람은 ' + esc(ybp.rel) + '이라 좋아해도 먼저 티를 내지 않아요. 그래서 애매함이 오래 이어져요.',
      senseHead: '답답한 그 느낌, 착각 아니에요',
      sense: '느끼는 게 이상한 게 아니에요. ' + esc(m.diag.tension.reason) + ' ' + esc(m.diag.contact.reason)
    };
  }

  function behaviorNotes(m) {
    const a = m.diag.answers;
    const y = m.you;
    const yb = y.mbti ? MBTI_TYPES[y.mbti] : null;
    const ybl = y.mbti ? MBTI_BLEND[y.mbti] : null;
    const ybp = BRANCH_PLAIN[y.dayBranch.ko];
    const el = ELEMENT_PLAIN[y.dayStem.el];
    const out = [];

    if (a.tension === 'night') {
      const nightType = (y.dayBranch.ko === '자' || y.dayBranch.ko === '해');
      out.push({ q: '밤에는 다정한데 낮에는 조용한 이유',
        a: (nightType
            ? '이 사람은 밤에 마음이 깊어지는 편이에요. 그래서 낮에는 주변 사람과 같은 톤으로 돌아가면서 온도가 낮게 보여요. 마음이 식어서가 아니에요.'
            : '낮에는 생활 모드, 밤에는 마음 모드로 바뀌는 타입이에요. 그래서 낮에는 주변 사람과 같은 톤으로 돌아가면서 온도가 낮게 보여요. 마음이 식어서가 아니에요.') +
          (y.mbti && y.mbti[0] === 'I' ? ' ' + y.mbti + '라 사람 많은 자리에서는 더 조용해져요.' : '') });
    }
    if (a.tension === 'dry') {
      out.push({ q: '답장이 짧고 느린 이유',
        a: '대화를 “처리”하는 습관이거나, 긴 답장이 부담인 경우예요. ' + (yb ? esc(yb.contact) : '') + ' 짧게 보내면 오히려 반응이 돌아와요.' });
    }
    if (a.signal === 'brake') {
      out.push({ q: '얼굴 보면 거리를 두는 이유',
        a: '호감이 없어서보다, 최근에 선을 넘었다고 느꼈을 때 나오는 반응이에요. ' + (ybl ? '특히 ' + y.mbti + '는 확신이 안 서면 한 걸음 물러나요.' : '그 사람은 ' + esc(el.key) + '이라 확신이 서기 전에 거리를 확인해요.') });
    }
    if (a.initiator === 'meFirst' || a.initiator === 'fading') {
      out.push({ q: '내가 연락하면 받아만 주는 이유',
        a: '피하는 게 아니라 굳이 애쓸 필요를 못 느끼는 거예요. 그 사람 입장에서는 “이미 이어지고 있는 관계”라서요.' });
    }
    if (a.signal === 'same') {
      out.push({ q: '모두에게 똑같이 대하는데 나만 다르게 느껴지는 이유',
        a: '기본 태도가 모두에게 비슷한 편이에요. ' + (ybl ? esc(ybl.short) + ' 쪽이라 더 그래요.' : '') + ' 차이는 말의 양보다 “먼저 묻는지”에서 나와요.' });
    }
    if (a.signal === 'special') {
      out.push({ q: '티는 안 내는데 자꾸 신경 쓰이는 이유',
        a: '말로 표현하기 전에 태도로 먼저 새는 타입이에요. ' + (ybl ? esc(ybl.move) + '.' : '') });
    }
    if (a.initiator === 'theyFirst' && a.tension === 'polite') {
      out.push({ q: '먼저 연락은 오는데 대화가 얕은 이유',
        a: '호감의 기본값은 있는데 아직 조심하는 중이에요. 사적인 질문을 하나 보태면 톤이 바뀌어요.' });
    }
    if (a.signal === 'unsure') {
      out.push({ q: '아직 감이 안 잡히는 이유',
        a: '신호가 없어서가 아니라 접점이 얇아서예요. 관찰 횟수가 부족한 거예요.' });
    }
    const generic = (ybl ? '말보다 행동으로 마음을 보여주는 편이에요. ' : '') + '타고난 기질로는 ' + esc(el.inside) + '.';
    if (out.length < 3) out.push({ q: '이 사람이 마음을 보여주는 방식', a: generic });

    return out.slice(0, 3);
  }

  function mindWords(m) {
    if (m.mind.top === 'into') return ['눈에 들어오는 사람', '궁금한 사람', '의식하는 사람'];
    if (m.mind.top === 'hes') return ['좋은 사람', '조심스러운 사람', '가끔 생각나는 사람'];
    return ['편한 사람', '고마운 사람', '안심되는 사람'];
  }

  function cardMind(m) {
    const c = mindCopy(m);
    const words = mindWords(m);
    const notes = behaviorNotes(m);

    let html = '<div class="mind-badge"><span class="mb-dot"></span>그 사람 머릿속: <b>' + esc(c.label) + '</b></div>' +
      '<div class="mind-split">' +
        mindRow('관심 있음', m.mind.into, 'hot') +
        mindRow('좋아하는데 망설임', m.mind.hes, 'warm') +
        mindRow('편한 사이', m.mind.com, 'cool') +
      '</div>' +
      '<h3 class="mind-head">' + esc(c.head) + '</h3>' +
      '<p class="mind-lead">' + c.body + '</p>' +
      '<p class="ev"><span>근거</span>생년월일로 보는 기질 + MBTI + 4문항에서 고르신 상황을 같이 봤어요.</p>';

    html += '<div class="sense-box">' +
      '<div class="sense-head">🔮 ' + esc(c.senseHead) + '</div>' +
      '<p>' + c.sense + '</p>' +
      '</div>';

    html += '<div class="mind-words"><span class="mw-label">그 사람이 지금 나를 부르는 단어</span><div class="mw-chips">' +
      words.map((w) => '<span class="mw-chip">' + esc(w) + '</span>').join('') +
      '</div></div>';

    html += '<div class="blk"><div class="blk-t"><b>🧠 왜 이런 행동을 할까</b></div>';
    notes.forEach((n) => {
      html += '<div class="why-row"><b>' + esc(n.q) + '</b><p>' + n.a + '</p></div>';
    });
    html += '<p class="ev"><span>근거</span>위 세 가지를 겹쳐서 읽었어요 — 기질, MBTI 표현 방식, 그리고 지금 고르신 상황이에요.</p></div>';

    /* 내가 고른 상황 요약 */
    html += '<div class="picked">' +
      '<div class="picked-head">내가 고른 상황 <span>4문항 반영</span></div>' +
      m.diag.rows.map((r) => '<div class="picked-row"><span>' + r.no + '</span><b>' + esc(r.title) + '</b><i>' + esc(r.label) + '</i></div>').join('') +
      '</div>';

    return html;
  }

  function mindRow(label, pct, cls) {
    return '<div class="mind-row ' + cls + '">' +
      '<span class="mr-l">' + esc(label) + '</span>' +
      '<span class="mr-track"><i style="width:' + pct + '%"></i></span>' +
      '<b class="mr-n">' + pct + '%</b></div>';
  }

  function statBox(value, unit, label) {
    return '<div class="stat-box"><b>' + value + '<span>' + unit + '</span></b><i>' + esc(label) + '</i></div>';
  }

  function cardContact(m) {
    const yb = m.you.mbti ? MBTI_TYPES[m.you.mbti] : null;
    const ybp = BRANCH_PLAIN[m.you.dayBranch.ko];
    const slot = TIME_SLOT[m.you.dayBranch.ko];
    const weekend = slot.time.indexOf('주말') > -1;
    const days = weekend ? ['토', '일'] : ['월', '화', '수', '목', '금'];
    const day = days[m.seed % days.length];

    const expect = m.prob >= 60
      ? '이번 주에 먼저 연락이 올 확률은 <b>' + m.prob + '%</b>예요. 먼저 오는 날이 하루는 있을 거예요. 기다리기보다 한 번 받아주는 쪽이 흐름이 좋아요.'
      : m.prob >= 45
        ? '이번 주에 먼저 올 확률은 <b>' + m.prob + '%</b>, 절반 조금 넘어요. 내가 한 번 트면 흐름이 생기는 정도예요.'
        : '이번 주에 먼저 올 확률은 <b>' + m.prob + '%</b>로 낮아요. 기다리기보다 접점을 새로 만드는 게 빨라요.';

    let html = '<div class="stat-row">' +
      statBox(m.prob, '%', '먼저 연락 올 확률') +
      statBox(m.reply, '%', '답장 올 확률') +
      statBox(m.temp, '°', '속마음 온도') +
      '</div>' +
      '<p class="mind-lead">' + expect + '</p>';

    html += '<div class="golden"><div class="g-label">이번 주 골든타임</div>' +
      '<div class="g-time">' + day + '요일 · ' + esc(slot.time) + '</div>' +
      '<div class="g-why">' + esc(slot.why) + '</div></div>';

    html += '<div class="blk"><div class="blk-t"><b>⏰ 언제, 얼마나 기대하면 될까</b></div>' +
      '<div class="why-row"><b>연락 텀은 이 정도</b><p>' + esc(ybp.pace) + '. ' + (yb ? esc(yb.contact) : '') + '</p></div>' +
      '<div class="why-row"><b>확률이 이렇게 나온 이유</b><p>' + esc(m.diag.initiator.probWhy) + '</p></div>' +
      '<p class="ev"><span>근거</span>그 사람의 연락 리듬(생년월일) + ' + (yb ? 'MBTI 표현 방식 + ' : '') + '고르신 상황 4개를 같이 계산했어요.</p></div>';

    return html;
  }

  /* 카드 ④ 그래서 나, 지금 뭐 하면 돼? */
  const ONETHING_BY_JUDGE = {
    brake: '이번 주는 확인을 요구하지 말고, 상대가 좋아하는 걸 하나 기억해뒀다가 그걸로 한 번만 말 걸기.',
    timing: '이번 주 안에 1:1 약속 하나 잡기. 장소는 내가 정하고, 시간은 상대 리듬에 맞추기.',
    aligned: '이번 주에 다음 약속을 먼저 잡기. 감정 확인은 그 자리에서 자연스럽게 꺼내기.',
    quiet: '이번 주에 둘만 하는 짧은 일 하나 만들기 — 같이 커피, 같이 10분 걷기처럼 목적 없는 시간.',
    heat: '이번 주는 텐션 그대로 두고, 두 사람이 어떤 사이인지 한 번만 가볍게 확인하기.',
    friction: '이번 주는 농담의 선을 한 칸 뒤로. 대신 진지한 말은 한 번만, 짧게.',
    slow: '이번 주에 둘만 볼 자리 하나 만들기. 30분이면 충분해요.',
    cold: '이번 주는 연락 횟수를 늘리지 말고, 마주칠 때 1분 인사 한 번을 확실하게.'
  };

  const SAYS_BY_JUDGE = {
    brake: { label: '브레이크 풀리는 한 마디', text: '"재촉하려는 건 아니야. 다음에 한 시간만 보면 좋겠어. 네 속도로."' },
    timing: { label: '타이밍 넘기는 한 마디', text: '"이번 주 목요일 저녁 어때? 네가 좋아하는 데로 맞출게."' },
    aligned: { label: '관계를 굳히는 한 마디', text: '"요즘 너랑 얘기하는 게 제일 재밌어. 다음엔 둘이 보자."' },
    friction: { label: '마찰 줄이는 한 마디', text: '"아까 내가 세게 말했지. 그렇게 들릴 줄 몰랐어. 미안."' },
    quiet: { label: '장면을 만드는 한 마디', text: '"이번 주에 같이 해보고 싶은 게 있는데, 시간 될 때 알려줄래?"' },
    heat: { label: '속도를 맞추는 한 마디', text: '"나도 가까워지고 싶은데, 급하게 굴러가진 말자. 천천히 가도 되지?"' },
    slow: { label: '접점 만드는 한 마디', text: '"이거 보다가 너 생각나서. 다음에 같이 보러 갈래?"' },
    cold: { label: '부담 없는 한 마디', text: '"바쁘면 답장 안 해도 돼. 그냥 생각나서."' }
  };

  function cardAction(m) {
    const a = m.diag.answers;
    const yb = m.you.mbti ? MBTI_BLEND[m.you.mbti] : null;
    const el = ELEMENT_PLAIN[m.you.dayStem.el];
    const judgeSay = SAYS_BY_JUDGE[m.judge.key] || SAYS_BY_JUDGE.slow;
    const firstLine = FIRST_LINE[m.phase.key] || '"요즘 어떻게 지내? 생각나서."';

    /* 원씽 */
    let oneThing = ONETHING_BY_JUDGE[m.judge.key] || ONETHING_BY_JUDGE.slow;
    const slot = TIME_SLOT[m.you.dayBranch.ko];
    const weekend = slot.time.indexOf('주말') > -1;
    const day = (weekend ? ['토', '일'] : ['월', '화', '수', '목', '금'])[m.seed % (weekend ? 2 : 5)];
    const slotTime = slot.time.replace(/^주말\s*/, '');
    if ((m.judge.key === 'timing' || m.judge.key === 'aligned') && a.initiator === 'theyFirst') {
      oneThing = '이번 주 ' + day + '요일 ' + slotTime + ', 받기만 하지 말고 먼저 한 번 보내기. 케미가 좋은 조합은 그 한 번이 온도를 확 올려요.';
    } else if (m.phase.key === 'cut') {
      oneThing = '이번 주는 연락하지 말고, 마주칠 때 1분 인사 한 번. 다시 이어지는 건 그 1분에서 시작해요.';
    }

    /* 금지 행동 */
    const dontsAll = [
      (yb ? yb.lock : el.avoid),
      pickAvoid(m.diag),
      m.diag.contact.avoid
    ];
    const donts = dontsAll.filter((d, i) => dontsAll.indexOf(d) === i).slice(0, 3);

    /* 4주 */
    const w3 = a.contact === 'dup'
      ? '만남이 끝난 뒤 "다음엔 언제 볼까"를 내가 먼저 꺼내보세요. 다음 약속을 잡는 쪽이 관계의 속도를 정해요.'
      : '1:1로 1시간 약속을 제안하세요. "같이"가 들어간 구체적인 제안이 좋아요. 거절당해도 관계가 깨지지 않는 수준으로.';
    const weeks = [
      { n: 'W1', title: '온도 재기', body: '관찰 포인트는 하나예요 — ' + m.diag.signal.check + '. 기본 케미 ' + m.base.score + '°가 실제로 보이는지 세는 주간이에요.' },
      { n: 'W2', title: '접점 만들기', body: m.diag.contact.week },
      { n: 'W3', title: '확인하기', body: w3 },
      { n: 'W4', title: '정리하기', body: '확답을 요구하지 말고 내 태도를 정하세요. 상대가 움직였으면 한 걸음 더, 아니면 내 에너지를 다른 곳으로 돌리세요.' }
    ];

    let risk;
    if (m.rel.type === '충') risk = '끌림이 강한 만큼 말투 하나에 크게 흔들려요. 화가 올라올 때는 말하지 말고 하루 뒤에 말하세요.';
    else if (m.flow.type === '상극') risk = '기질이 서로 누르는 쪽이라, 좋을 때는 빠른데 지칠 때 감정이 먼저 상해요. 세게 밀지 않는 게 오래 가는 길이에요.';
    else if (a.signal === 'brake') risk = '말투 하나에 크게 흔들리는 구간이에요. 화가 올라올 때는 말하지 말고 하루 뒤에 말하세요.';
    else if (a.tension === 'dry') risk = '내가 쓰는 만큼 안 돌아오면 감정이 먼저 상해요. 답장 길이를 상대에 맞추면 덜 지쳐요.';
    else if (m.you.mbti && m.me.mbti && m.you.mbti[2] !== m.me.mbti[2]) risk = '상대는 해결하려 하고 나는 공감받고 싶어 해요. "조언 말고 들어줘"를 미리 말해두면 절반은 해결돼요.';
    else risk = '온도가 오르면 내가 먼저 다가가고 싶어져요. 속도를 상대에 맞추는 게 오래 가는 길이에요.';

    let html = '<div class="onething-box">' +
      '<div class="ot-label">오늘 당장 할 단 하나</div>' +
      '<p class="ot-text">' + esc(oneThing) + '</p>' +
      '<p class="ot-sub">이 하나만 해도 이번 주는 충분해요.</p>' +
      '</div>';

    html += '<div class="blk"><div class="blk-t"><b>💬 먹히는 말 2개</b></div>' +
      '<div class="say-box"><div class="s-label">가볍게 트는 첫 문장</div><p>' + esc(firstLine) + '</p></div>' +
      '<div class="say-box"><div class="s-label">' + esc(judgeSay.label) + '</div><p>' + esc(judgeSay.text) + '</p></div>' +
      '<p class="say-note">보내기 전 규칙: 답장은 상대가 보낸 뒤 2~6시간 안에. 같은 날 두 번 연속은 보내지 않기.</p></div>';

    html += '<div class="blk"><div class="blk-t"><b>🚫 절대 하면 안 되는 행동</b></div>' +
      '<ul class="dont-list">' + donts.map((d) => '<li><span class="x">✕</span><span>' + esc(d) + '</span></li>').join('') + '</ul>' +
      '<p class="ev"><span>근거</span>그 사람이 선을 긋는 지점(' + (yb ? m.you.mbti + ' 성향' : '타고난 기질') + ')과 지금 고르신 상황에서 나왔어요.</p></div>';

    html += '<div class="blk"><div class="blk-t"><b>📅 앞으로 4주 흐름</b></div>' +
      '<div class="weeks">' + weeks.map((w) => '<div class="week"><span class="week-n">' + w.n + '</span><div><b>' + esc(w.title) + '</b><p>' + esc(w.body) + '</p></div></div>').join('') + '</div>' +
      '</div>';

    html += '<div class="blk"><div class="blk-t"><b>⚠️ 이 관계의 리스크</b></div>' +
      '<p class="blk-p">' + esc(risk) + '</p></div>';

    return html;
  }

  /* ---------------------------------------------------------
     10. 결과 화면 렌더
     --------------------------------------------------------- */
  let current = null;
  let unlocked = BETA_FREE_MODE;
  if (!BETA_FREE_MODE) {
    try { unlocked = localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { unlocked = false; }
  }

  function cardShell(no, title, sub, body, accent) {
    return '<section class="q-card' + (accent ? ' accent' : '') + '">' +
      '<div class="q-head">' +
        '<span class="q-no">' + no + '</span>' +
        '<div class="q-tt"><b>' + title + '</b><span>' + sub + '</span></div>' +
      '</div>' +
      '<div class="q-body">' + body + '</div>' +
    '</section>';
  }

  function renderHero(m) {
    const circ = 2 * Math.PI * 94;
    const myChip = STEM_PLAIN[m.me.dayStem.ko].chip;
    const youChip = STEM_PLAIN[m.you.dayStem.ko].chip;
    return '<section class="result-hero">' +
      '<p class="kicker">그 사람 마음 온도</p>' +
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
      '<h1 class="chemi-title">' + esc(m.title.title) + '</h1>' +
      '<p class="chemi-sub">' + esc(m.title.sub) + '</p>' +
      '<p class="chemi-verdict">' + m.verdict + '</p>' +
      '<div class="duo">' +
        '<div class="duo-person"><div class="duo-role">나</div><div class="duo-name">' + esc(myChip) + '</div><div class="duo-meta">' + (m.me.mbti || 'MBTI 모름') + ' · ' + esc(ELEMENT_PLAIN[m.me.dayStem.el].key) + '</div></div>' +
        '<div class="duo-x">×</div>' +
        '<div class="duo-person"><div class="duo-role">그 사람</div><div class="duo-name">' + esc(youChip) + '</div><div class="duo-meta">' + (m.you.mbti || 'MBTI 모름') + ' · ' + esc(ELEMENT_PLAIN[m.you.dayStem.el].key) + '</div></div>' +
      '</div>' +
    '</section>';
  }

  const CARD_META = [
    { no: '1', title: '나랑 진짜 잘 맞는 사람일까?', sub: '기본 케미 · 생년월일 + MBTI' },
    { no: '2', title: '그 사람, 나한테 관심 있는 걸까?', sub: '내 촉이 맞는지 · 4문항까지' },
    { no: '3', title: '연락은 언제, 얼마나 기대해도 될까?', sub: '연락 확률 · 이번 주 골든타임' },
    { no: '4', title: '그래서 나, 지금 뭐 하면 돼?', sub: '원씽 · 먹히는 말 · 4주 흐름' }
  ];

  function renderResult(model) {
    current = model;
    const root = $('#result-root');
    const circ = 2 * Math.PI * 94;

    let html = renderHero(model);

    html += cardShell(CARD_META[0].no, CARD_META[0].title, CARD_META[0].sub, cardChem(model));

    if (unlocked || BETA_FREE_MODE) {
      html += cardShell(CARD_META[1].no, CARD_META[1].title, CARD_META[1].sub, cardMind(model), true);
      html += cardShell(CARD_META[2].no, CARD_META[2].title, CARD_META[2].sub, cardContact(model));
      html += cardShell(CARD_META[3].no, CARD_META[3].title, CARD_META[3].sub, cardAction(model));
    } else {
      html += lockedCards();
    }

    html += '<p class="footnote"><b>어떻게 계산했어요?</b><br>' +
      '생년월일로는 타고난 기질과 관계에서의 결을, MBTI로는 표현 방식과 연락 스타일을 봤어요. 여기에 4문항에서 고르신 지금 상황을 얹어서, 상대의 마음·연락·행동을 한 번에 풀었어요. ' +
      '기질은 태어난 날의 전통적인 계산 방식을 참고했고, 같은 입력이면 항상 같은 결과가 나와요. 재미로 보는 콘텐츠예요.</p>';

    if (BETA_FREE_MODE) html += renderShare();

    html += '<button type="button" class="cta ghost" id="again-btn" style="margin-top:14px">다른 사람으로 다시 보기</button>';

    root.innerHTML = html;

    if (!unlocked && !BETA_FREE_MODE) showBuyBar(true);
    else showBuyBar(false);

    const shareEl = $('#share-url');
    if (shareEl) shareEl.textContent = shareUrl();

    animateGauge(model.temp, circ);
  }

  function lockedCards() {
    const items = [
      { no: '2', t: '그 사람 머릿속 (관심 · 망설임 · 편한 사이)', l: ['지금 그 사람이 당신을 어디에 두고 있는지', '내 촉이 맞는지 아닌지, 왜 그런 행동을 하는지'] },
      { no: '3', t: '연락 확률 · 골든타임', l: ['이번 주 먼저 올 확률과 답장 확률', '연락이 가장 잘 통하는 요일·시간대'] },
      { no: '4', t: '오늘 할 단 하나 · 먹히는 말', l: ['지금 바로 쓸 문장 2개', '하면 안 되는 행동과 4주 흐름'] }
    ];
    let html = '';
    items.forEach((it) => {
      html += '<section class="q-card locked">' +
        '<div class="q-head"><span class="q-no">' + it.no + '</span><div class="q-tt"><b>' + esc(it.t) + '</b><span>전체 리포트에서 열려요</span></div></div>' +
        '<div class="q-body"><div class="locked-lines">' + it.l.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' +
        '<div class="lock-overlay"><span class="lock-pill">🔒 잠금</span></div></div></section>';
    });
    html += '<button type="button" class="cta outline" id="cta-inline">전체 리포트 열기 — ' + PAYMENT_CONFIG.priceLabel + '</button>';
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
      title: '썸각 — 썸·속마음 판독기',
      text: 'MBTI와 생년월일로 상대 속마음 온도 보기 · 지금 오픈 베타 무료',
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
  }

  function showBuyBar(on) {
    const bar = $('#buy-bar');
    if (!bar) return;
    if (BETA_FREE_MODE) on = false;
    bar.hidden = !on;
    const app = $('.app');
    if (app) app.classList.toggle('has-buybar', on);
    requestAnimationFrame(() => bar.classList.toggle('is-on', on));
  }

  /* ---------------------------------------------------------
     11. 모달 · 결제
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
     12. 입력 화면
     --------------------------------------------------------- */
  const dateState = {
    me:  { text: '', cal: 'solar', sex: 'f' },
    you: { text: '', cal: 'solar', sex: 'm' }
  };
  const mbtiSel = { me: null, you: null };

  function digitsOf(str) {
    return String(str || '').replace(/[^0-9]/g, '').slice(0, 8);
  }

  function formatDate(digits) {
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return digits.slice(0, 4) + '-' + digits.slice(4);
    return digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6, 8);
  }

  function typeDate(p) {
    const el = $('#' + p + '-date');
    const prevDigits = digitsOf(dateState[p].text);
    const rawDigits = digitsOf(el.value);
    let digits = rawDigits;
    const shortened = el.value.length < dateState[p].text.length && rawDigits === prevDigits;
    if (shortened && prevDigits.length) digits = prevDigits.slice(0, prevDigits.length - 1);
    dateState[p].text = formatDate(digits);
    if (el.value !== dateState[p].text) el.value = dateState[p].text;
    try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
    el.classList.toggle('is-empty', !digits.length);
    refreshPerson(p);
  }

  function readDate(p) {
    const digits = digitsOf(dateState[p].text);
    if (digits.length !== 8) return { ok: false, reason: 'short', filled: digits.length };
    const y = +digits.slice(0, 4);
    const m = +digits.slice(4, 6);
    const d = +digits.slice(6, 8);
    if (y < 1940 || y > 2015) return { ok: false, reason: 'range', y: y };
    if (m < 1 || m > 12) return { ok: false, reason: 'bad-month' };
    const rd = resolveDate(y, m, d, dateState[p].cal);
    if (!rd.ok) return { ok: false, reason: rd.reason, y: y, m: m, leapMonth: rd.leapMonth };
    return {
      ok: true, y: y, m: m, d: d,
      cal: dateState[p].cal,
      sex: dateState[p].sex,
      solar: rd.solar,
      lunar: rd.lunar || solarToLunar(rd.solar.y, rd.solar.m, rd.solar.d),
      person: computePerson({ y: y, m: m, d: d, cal: dateState[p].cal, sex: dateState[p].sex, mbti: null })
    };
  }

  function dateErrorText(p, rd) {
    switch (rd.reason) {
      case 'short':
        return rd.filled === 0
          ? '숫자만 쳐도 돼요 · 예) 19830924'
          : rd.filled + '/8자리 · ' + (8 - rd.filled) + '자리 더 치면 성향이 나와요';
      case 'range':
        return '1940년 ~ 2015년생까지만 볼 수 있어요 (지금 ' + rd.y + '년으로 읽었어요)';
      case 'bad-month':
        return '월은 01~12 사이로 넣어주세요';
      case 'no-such-date':
        return '그 날짜는 달력에 없어요. 하루만 다시 확인해 주세요';
      case 'no-leap-year':
        return '음력 ' + rd.y + '년에는 윤달이 없어요. ‘음력’으로 넣거나 다른 해를 확인해 주세요';
      case 'other-leap-month':
        return '음력 ' + rd.y + '년 윤달은 ' + rd.leapMonth + '월이에요. 윤' + rd.leapMonth + '월로 다시 넣어주세요';
      case 'no-lunar-day':
        return '음력 ' + rd.y + '년 ' + rd.m + '월에 그런 날이 없어요 (그 달은 29일까지예요)';
      default:
        return '날짜를 다시 확인해 주세요';
    }
  }

  function refreshPerson(p) {
    const chip = $('#' + p + '-pillar');
    const hint = $('#' + p + '-hint');
    const input = $('#' + p + '-date');
    const rd = readDate(p);
    const lab = CAL_LABEL[dateState[p].cal];

    if (rd.ok) {
      const ps = rd.person;
      const sp = STEM_PLAIN[ps.dayStem.ko];
      chip.textContent = sp.chip + ' · ' + ELEMENT_PLAIN[ps.dayStem.el].key;
      chip.classList.add('on');
      input.classList.remove('is-bad');
      if (dateState[p].cal === 'solar') {
        hint.innerHTML = '양력 ' + ps.dateLabel + ' 기준 · 음력 ' + lunarLabel(rd.lunar) + ' · ' + SEX_LABEL[dateState[p].sex];
      } else {
        hint.innerHTML = lab + ' ' + lunarLabel(rd.lunar) + ' → 양력 ' + ps.dateLabel + ' 로 계산 · ' + SEX_LABEL[dateState[p].sex];
      }
      hint.classList.remove('is-bad');
    } else {
      chip.textContent = rd.reason === 'short' && rd.filled === 0
        ? '생년월일을 넣으면 성향이 나와요'
        : '생년월일을 확인해 주세요';
      chip.classList.remove('on');
      input.classList.toggle('is-bad', rd.filled === 8);
      hint.textContent = dateErrorText(p, rd);
      hint.classList.toggle('is-bad', rd.filled === 8);
    }
  }

  function setSeg(p, group, value) {
    if (group === 'cal') dateState[p].cal = value;
    else dateState[p].sex = value;
    const host = $('#' + p + '-' + group);
    if (host) {
      $$('button', host).forEach((b) => {
        const on = b.dataset.v === value;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    refreshPerson(p);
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

  const diagAnswers = { contact: null, initiator: null, tension: null, signal: null };

  function buildDiagnostics() {
    const host = $('#diag-list');
    let html = '';
    DIAG.forEach((q) => {
      html += '<div class="diag-q" data-qkey="' + q.key + '">' +
        '<div class="dq-head">' +
          '<span class="dq-no">' + q.no + '</span>' +
          '<div class="dq-tt"><b>' + esc(q.title) + '</b><span>' + esc(q.hint) + '</span></div>' +
          '<span class="dq-mark" aria-hidden="true">✓</span>' +
        '</div>' +
        '<div class="diag-opts" role="radiogroup" aria-label="' + esc(q.title) + '">' +
          q.options.map((o) => '<button type="button" class="opt" data-q="' + q.key + '" data-key="' + o.key + '" role="radio" aria-checked="false">' + esc(o.label) + '</button>').join('') +
        '</div>' +
      '</div>';
    });
    host.innerHTML = html;
    updateDiagCount();
  }

  function updateDiagCount() {
    const done = DIAG.filter((q) => diagAnswers[q.key]).length;
    const el = $('#diag-count');
    if (!el) return;
    el.textContent = done + '/4';
    el.classList.toggle('done', done === 4);
  }

  function selectDiag(qKey, oKey) {
    diagAnswers[qKey] = oKey;
    const wrap = $('.diag-q[data-qkey="' + qKey + '"]');
    if (wrap) {
      wrap.classList.remove('is-missing');
      wrap.classList.toggle('is-done', true);
      $$('.opt', wrap).forEach((b) => {
        const on = b.dataset.key === oKey;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    updateDiagCount();
    if (DIAG.every((q) => diagAnswers[q.key])) {
      const w = $('#diag-warn');
      if (w) w.hidden = true;
    }
  }

  function showDiagWarn(missing) {
    const warn = $('#diag-warn');
    const first = missing[0];
    $$('.diag-q').forEach((el) => el.classList.remove('is-missing'));
    missing.forEach((q) => {
      const el = $('.diag-q[data-qkey="' + q.key + '"]');
      if (el) el.classList.add('is-missing');
    });
    warn.textContent = missing.length === 1
      ? first.no + '번 ' + first.title + ' 하나만 고르면 돼요. 나머지는 다 골랐어요.'
      : missing.map((q) => q.no + '번').join(', ') + ' 질문만 남았어요. 4개 다 고르면 바로 볼 수 있어요.';
    warn.hidden = false;
    const target = $('.diag-q[data-qkey="' + first.key + '"]');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
     13. 이벤트
     --------------------------------------------------------- */
  function goInput() {
    $('#view-result').hidden = true;
    $('#view-input').hidden = false;
    showBuyBar(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function init() {
    buildMbtiGrid('me');
    buildMbtiGrid('you');
    buildDiagnostics();
    initPaywallContent();

    const betaBar = $('#beta-bar');
    if (betaBar) betaBar.hidden = !BETA_FREE_MODE;

    ['me', 'you'].forEach((p) => {
      const dateEl = $('#' + p + '-date');
      dateEl.addEventListener('input', () => typeDate(p));
      dateEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); dateEl.blur(); }
      });
      dateEl.addEventListener('paste', (e) => {
        const txt = (e.clipboardData || window.clipboardData);
        if (!txt) return;
        e.preventDefault();
        dateState[p].text = formatDate(digitsOf(txt.getData('text')));
        dateEl.value = dateState[p].text;
        refreshPerson(p);
      });
      ['cal', 'sex'].forEach((group) => {
        $('#' + p + '-' + group).addEventListener('click', (e) => {
          const btn = e.target.closest('button');
          if (!btn) return;
          setSeg(p, group, btn.dataset.v);
        });
      });
      $('#' + p + '-mbti').addEventListener('click', (e) => {
        const btn = e.target.closest('.mbti-btn');
        if (!btn) return;
        setMbti(p, btn.dataset.code);
      });
    });

    $('#diag-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      selectDiag(btn.dataset.q, btn.dataset.key);
    });

    $('#reading-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const meIn = readDate('me');
      const youIn = readDate('you');
      const err = $('#form-error');
      if (!meIn.ok) {
        const el = $('#me-date');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return showFormError('내 생년월일 · ' + dateErrorText('me', meIn));
      }
      if (!youIn.ok) {
        const el = $('#you-date');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return showFormError('그 사람 생년월일 · ' + dateErrorText('you', youIn));
      }
      const missing = DIAG.filter((q) => !diagAnswers[q.key]);
      if (missing.length) {
        err.hidden = true;
        return showDiagWarn(missing);
      }
      err.hidden = true;
      const warn = $('#diag-warn');
      if (warn) warn.hidden = true;

      const me = Object.assign({}, meIn, { mbti: mbtiSel.me && mbtiSel.me !== 'UNKNOWN' ? mbtiSel.me : null });
      const you = Object.assign({}, youIn, { mbti: mbtiSel.you && mbtiSel.you !== 'UNKNOWN' ? mbtiSel.you : null });

      const model = analyze(me, you, Object.assign({}, diagAnswers));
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
    });

    $('#back-btn').addEventListener('click', goInput);

    document.addEventListener('click', (e) => {
      if (e.target.closest('#open-paywall') || e.target.closest('#cta-inline')) openPaywall();
      if (e.target.closest('#again-btn')) goInput();
      if (e.target.closest('[data-close]') || e.target.closest('#sheet-close')) closePaywall();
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
