/**
 * 一周年纪念网页配置文件
 * 后续替换为你们的真实回忆时，只需修改此文件并替换 assets/ 下的图片、音频与 45 秒视频即可。
 */
window.ANNIVERSARY_CONFIG = {
  // 基础称呼与纪念日
  nickname: '亲亲老婆',
  passcode: '1224', // 4 位或 6 位纪念日数字（示例：12月24日）
  passcodeHint: '是我们故事开始的那一天（示例密码：1224）',
  startDate: '2025.12.24',
  endDate: '2026.12.24',
  ticketNumber: 'No. 0365',

  // 音频与压轴短片路径（留空时自动启用内置暖调钢琴与 45 秒导演预览模式）
  bgmUrl: '',          // 例：'./assets/bgm-piano.mp3'
  finaleVideoUrl: '',  // 例：'./assets/anniversary_finale_45s_web.mp4'
  finalePoster: './assets/finale_fireworks.webp',

  // 第 2 屏：我们的年度数字
  stats: [
    {
      label: '在一起的日子',
      value: 365,
      suffix: ' 天',
      note: '约 8,760 个想你的小时',
      isInfinity: false,
    },
    {
      label: '一起看过的风景',
      value: 6,
      suffix: ' 座城',
      note: '18 个存进相册的角落',
      isInfinity: false,
    },
    {
      label: '舍不得删的照片',
      value: 1284,
      suffix: '+',
      note: '手机内存里全都是你的名字',
      isInfinity: false,
    },
    {
      label: '喊你「亲亲老婆」的次数',
      value: 0,
      suffix: '',
      note: '数不清，以后还会一直喊下去',
      isInfinity: true,
    },
  ],

  // 第 3 屏：心动聊天回放
  chats: [
    {
      time: '2025.12.24 22:48',
      sender: 'me',
      text: '到家了吗？外面风有点大，记得喝点热的。',
      innerOS: '其实发完这句，我盯着“对方正在输入…”等了整整三分钟，手心都在冒汗。',
    },
    {
      time: '2025.12.24 22:51',
      sender: 'her',
      text: '刚进门啦！今天跟你待在一起好开心，怎么时间过这么快呀。',
      innerOS: '看到这句话的时候我直接在路边傻笑出声，心里悄悄想：完了，这辈子大概逃不掉了。',
    },
    {
      time: '2026.03.18 00:12',
      sender: 'me',
      text: '睡不着的话，我陪你聊到困为止。',
      innerOS: '那阵子其实第二天一早还有事，但只要你还没睡，我就一点都不觉得困。',
    },
    {
      time: '2026.08.09 19:30',
      sender: 'her',
      text: '快看晚霞！好像我们上次在海边看到的那一片。',
      innerOS: '你每次看到好看的云、好吃的店，第一反应都是拍给我看，这是我这一年最幸福的事。',
    },
  ],

  // 第 4 屏：365 天时光胶卷（建议放与 45 秒短片不重复的精选照片）
  filmstrip: [
    {
      code: '01A',
      chapter: '初见与心动',
      dateStamp: "'25 12 24",
      location: '街角咖啡馆 · 雨夜',
      image: './assets/first_meet.webp',
      caption: '那天窗外下着细雨，两杯热咖啡冒着白气，我们聊到店里快打烊都舍不得走。',
    },
    {
      code: '02A',
      chapter: '烟火日常',
      dateStamp: "'26 02 14",
      location: '巷口深夜面馆',
      image: './assets/night_food.webp',
      caption: '原来浪漫不一定在高级餐厅，深夜和你分吃两碗热气腾腾的面，就足够治愈一整周。',
    },
    {
      code: '03A',
      chapter: '第一次一起远行',
      dateStamp: "'26 05 03",
      location: '黄金海岸 · 落日',
      image: './assets/seaside_trip.webp',
      caption: '海风吹乱了头发，落日把影子拉得很长，我牵着你的手想把那一秒偷偷按住暂停。',
    },
    {
      code: '04A',
      chapter: '属于你的生日',
      dateStamp: "'26 07 19",
      location: '暖灯小屋 · 烛光',
      image: './assets/birthday_night.webp',
      caption: '小小的草莓蛋糕和一根烛火，你闭眼许愿的时候，我的愿望就坐在我对面。',
    },
    {
      code: '05A',
      chapter: '秋夜漫步',
      dateStamp: "'26 10 11",
      location: '雨后老街 · 透明伞',
      image: './assets/polaroid_walk.webp',
      caption: '一把伞总是悄悄偏向你那边，肩膀湿了一半也觉得开心，因为你靠得离我特别近。',
    },
    {
      code: '06A',
      chapter: '冬日偏爱',
      dateStamp: "'26 12 10",
      location: '落日公园 · 暖阳',
      image: './assets/winter_hands.webp',
      caption: '天越来越冷，但只要握紧你的手，好像一整年的风雪都能被挡在外面。',
    },
  ],

  // 第 5 屏：暗房显影拍立得（正面擦拭/点击显影，背面手写悄悄话）
  polaroids: [
    {
      title: '显影 · 第一张',
      date: '2025.12.24',
      image: './assets/polaroid_walk.webp',
      frontCaption: '那晚雨后的路灯很温柔',
      letterTitle: '给亲亲老婆的悄悄话 · 01',
      letterBody:
        '其实我很少把肉麻的话挂在嘴边，但认识你之后，我真的变得很期待每一个明天。连等红灯、走夜路、逛超市这种极小的事，只要身边是你，都会突然变得很有意思。',
      letterSign: '—— 一直偷看你的我',
    },
    {
      title: '显影 · 第二张',
      date: '2026.05.03',
      image: './assets/seaside_trip.webp',
      frontCaption: '海风和落日都刚好',
      letterTitle: '给亲亲老婆的悄悄话 · 02',
      letterBody:
        '这一年我们也有过忙到顾不上彼此的时候，也有过倔强的小脾气。谢谢你总愿意在吵完架后还留一点点台阶给我，谢谢你包容我偶尔的笨拙，把我照顾得这么好。',
      letterSign: '—— 很庆幸遇见你的我',
    },
    {
      title: '显影 · 第三张',
      date: '2026.12.24',
      image: './assets/winter_hands.webp',
      frontCaption: '把手交给我吧',
      letterTitle: '给亲亲老婆的悄悄话 · 03',
      letterBody:
        '亲亲老婆，一周年快乐。谢谢你把这一整年的温柔、可爱和偏爱都给了我。接下来还有 45 秒的小电影，是我偷偷留给你的最后一份惊喜，深呼吸一下再点开哦。',
      letterSign: '—— 永远偏向你的我',
    },
  ],

  // 第 6 屏：45 秒压轴短片导演预览分镜（当 finaleVideoUrl 为空时自动播放）
  finaleStoryboard: [
    {
      start: 0,
      end: 4,
      type: '开场 · 实拍竖屏',
      frameMode: 'vertical',
      image: './assets/polaroid_walk.webp',
      subtitle: '写给我的亲亲老婆',
      duckingCue: '',
      motion: 'zoom-in',
    },
    {
      start: 4,
      end: 8,
      type: 'AI 微动合照 #1',
      frameMode: 'vertical',
      image: './assets/first_meet.webp',
      subtitle: '一转眼，365 天就这样过去了',
      duckingCue: '',
      motion: 'ai-gentle',
    },
    {
      start: 8,
      end: 12,
      type: '实拍竖屏 · 保留现场原声',
      frameMode: 'vertical',
      image: './assets/birthday_night.webp',
      subtitle: '这一年里，我最喜欢的声音',
      duckingCue: '现场原声透出：她的笑声 (BGM -8dB)',
      motion: 'pan-up',
    },
    {
      start: 12,
      end: 17,
      type: '横拍素材 · 居中胶片画框',
      frameMode: 'horizontal-framed',
      image: './assets/seaside_trip.webp',
      subtitle: '谢谢你陪我看过这么多风景',
      duckingCue: '',
      motion: 'pan-right',
    },
    {
      start: 17,
      end: 22,
      type: '高甜碎片 · 踩点快剪',
      frameMode: 'vertical',
      image: './assets/night_food.webp',
      subtitle: '把最普通的日子，都变得闪闪发光',
      duckingCue: '',
      motion: 'zoom-out',
    },
    {
      start: 22,
      end: 26,
      type: 'AI 微动合照 #2',
      frameMode: 'vertical',
      image: './assets/seaside_trip.webp',
      subtitle: '其实我也知道，我们有过疲惫和小脾气',
      duckingCue: '轻声原声呼吸留白',
      motion: 'ai-gentle',
    },
    {
      start: 26,
      end: 32,
      type: '副歌高潮 · 慢动作实拍',
      frameMode: 'vertical',
      image: './assets/finale_fireworks.webp',
      subtitle: '但每次回头看，最庆幸身边一直是你',
      duckingCue: '',
      motion: 'zoom-in',
    },
    {
      start: 32,
      end: 36,
      type: '温柔日常 · 胶片暖光',
      frameMode: 'horizontal-framed',
      image: './assets/winter_hands.webp',
      subtitle: '谢谢你把这么多偏爱和温柔，都给了我',
      duckingCue: '',
      motion: 'pan-left',
    },
    {
      start: 36,
      end: 41,
      type: 'AI 微动合照 #3 · 尾音收束',
      frameMode: 'vertical',
      image: './assets/finale_fireworks.webp',
      subtitle: '一周年快乐，我的亲亲老婆',
      duckingCue: '',
      motion: 'ai-gentle',
    },
    {
      start: 41,
      end: 45,
      type: '定格落款',
      frameMode: 'vertical-endcard',
      image: './assets/finale_fireworks.webp',
      subtitle: '第一个一年满分通关 · 2025.12.24 — 未完待续',
      duckingCue: '',
      motion: 'freeze',
    },
  ],

  // 第 7 屏：纪念票根信息
  ticket: {
    heroImage: './assets/finale_fireworks.webp',
    headline: '致我的亲亲老婆',
    messageLine1: '第一个 365 天满分通关',
    messageLine2: '未来的每一个一年，继续牵手慢慢走',
    footerDate: '2025.12.24 — 未完待续',
    stampText: '已续签 · 第二季开启',
  },
};
