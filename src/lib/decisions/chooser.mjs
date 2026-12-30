/**
 * Transparent, rule-based VPN service type chooser (v1.1.0).
 *
 * CRITICAL INDEPENDENCE GUARANTEE:
 * - Zero promotional weighting.
 * - Zero affiliate/commission variables.
 * - Output is identical with all promotions enabled or disabled.
 * - Explicitly allows "no_purchase" (无需购买/暂缓购买), "employer_network" (优先咨询单位网络),
 *   and "insufficient_info" (现有信息不足).
 */

export const CHOOSER_RULE_VERSION = '1.1.0';

export const OUTCOMES = {
  no_purchase: {
    id: 'no_purchase',
    label: '当前无需明确购买',
    badge: '暂缓购买 / 无需新购',
    tone: 'neutral',
    summary: '根据你目前填写的目的与上网环境，暂时没有证据表明必须额外付费购买 VPN 或代理服务。',
  },
  employer_network: {
    id: 'employer_network',
    label: '优先咨询单位提供的网络服务',
    badge: '企业授权优先',
    tone: 'info',
    summary: '涉及公司内网、办公系统或合规资料访问时，应优先使用单位 IT 部门授权的企业 VPN 或零信任方案，切勿自行用个人服务接入受限内网。',
  },
  commercial_vpn: {
    id: 'commercial_vpn',
    label: '考虑个人商业 VPN',
    badge: '常规个人商业 VPN',
    tone: 'primary',
    summary: '如果你主要希望加密公共 Wi-Fi 链路、简化跨设备客户端操作，并看重明确的隐私政策、审计披露和退款窗口，可以优先考察个人商业 VPN。',
  },
  proxy_subscription: {
    id: 'proxy_subscription',
    label: '进一步比较代理订阅服务（机场/规则代理）',
    badge: '按需比较代理订阅',
    tone: 'accent',
    summary: '如果你明确需要分流规则、多地区节点与第三方客户端灵活性，并愿意自行管理配置、承担更高条款核查责任，可进一步比较代理订阅服务。',
  },
  specialized_accelerator: {
    id: 'specialized_accelerator',
    label: '考虑特定用途的网络加速服务',
    badge: '特定用途加速器',
    tone: 'secondary',
    summary: '若唯一目的集中在特定联机游戏或单一应用链路优化，常规通用 VPN 往往不如针对该用途设计的合规加速服务精准。',
  },
  insufficient_info: {
    id: 'insufficient_info',
    label: '现有信息不足',
    badge: '待补充条件',
    tone: 'warning',
    summary: '关键条件缺失或彼此冲突，无法给出可靠的服务类型建议。请先确认使用目的、使用频率和所在网络限制。',
  },
};

/**
 * Evaluate user answers and return a transparent recommendation.
 * Completely independent of any commercial or promotion settings.
 *
 * @param {{
 *   purpose?: string,
 *   os?: string,
 *   scenario?: string,
 *   frequency?: string,
 *   budget?: string,
 *   deviceCount?: string,
 *   skill?: string,
 *   privacy?: string,
 *   hasEmployerNetwork?: string,
 *   specificAppNeed?: string
 * }} input
 */
export function evaluateServiceType(input = {}) {
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');
  const purpose = clean(input.purpose);
  const os = clean(input.os);
  const scenario = clean(input.scenario);
  const frequency = clean(input.frequency);
  const budget = clean(input.budget);
  const deviceCount = clean(input.deviceCount);
  const skill = clean(input.skill);
  const privacy = clean(input.privacy);
  const hasEmployerNetwork = clean(input.hasEmployerNetwork);
  const specificAppNeed = clean(input.specificAppNeed);

  const missing = [];
  if (!purpose) missing.push('使用目的');
  if (!scenario) missing.push('主要使用场景');
  if (!frequency) missing.push('使用频率');

  const verifyQuestions = [];
  const nextLinks = [
    { label: '查看评测方法与判断依据', href: '/methodology/' },
    { label: '打开费用试算器核算实际支出', href: '/tools/cost/' },
  ];

  // Hard conflict detection
  const conflicts = [];
  if (purpose === 'none_or_unsure' && frequency === 'daily' && specificAppNeed === 'game') {
    conflicts.push('你同时选择了“暂无明确目的”和“高频游戏加速”，请先确认真实需求。');
  }
  if (hasEmployerNetwork === 'yes_required' && purpose === 'public_wifi_only') {
    conflicts.push('单位要求内网授权与仅公共 Wi-Fi 防护可以分开处理，请先核实是否属于办公设备。');
  }
  if (privacy === 'high_audit' && budget === 'zero') {
    conflicts.push('“高隐私审计要求”与“完全零预算”通常存在明显冲突，免费商业模式多伴随额度或隐私权衡。');
  }

  if (conflicts.length > 0 && missing.length > 0) {
    return buildResult('insufficient_info', {
      reasons: [...conflicts, `缺少关键项：${missing.join('、')}。`],
      excludedReasons: ['条件不足或存在未消解冲突，避免给出武断购买建议。'],
      scope: ['适用于信息补充前的初步分流'],
      nonApplicable: ['不构成任何服务购买推荐'],
      costBasis: '暂不估算支出。请先确定实际使用月份和是否需要跨期订阅。',
      verifyQuestions: ['你的核心痛点是公共 Wi-Fi 加密、公司内网、规则分流，还是特定应用？', '一年预计实际使用几个月？'],
      nextLinks: [{ label: '阅读「我真的需要 VPN 吗」', href: '/guide/how-to-choose-vpn/' }, ...nextLinks],
      conflicts,
    });
  }

  if (missing.length >= 2 || (!purpose && !scenario)) {
    return buildResult('insufficient_info', {
      reasons: [`当前缺少关键输入：${missing.join('、')}。`],
      excludedReasons: ['为了防止误导性购买，向导不会在信息缺失时默认推荐付费服务。'],
      scope: ['建议补充使用目的、场景、频率后重新判断'],
      nonApplicable: ['不能用于直接下单'],
      costBasis: '未确认使用期限和流量规模，无法比较首付总额与实际月均成本。',
      verifyQuestions: ['是否已有公司/学校提供的 VPN？', '你的网络问题是否可以通过更换 DNS、浏览器设置或路由器解决？'],
      nextLinks: [{ label: '了解 VPN 基本原理', href: '/learn/vpn/' }, ...nextLinks],
      conflicts,
    });
  }

  // Rule 1: Employer / school network required
  if (hasEmployerNetwork === 'yes_required' || (scenario === 'work' && hasEmployerNetwork === 'yes')) {
    return buildResult('employer_network', {
      reasons: [
        '远程办公或内网访问场景下，企业/高校提供的授权接入方式才是合法且受管理的通道。',
        '自行购买个人服务无法替代单位证书、SSO 或零信任访问权限，还可能违反信息安全规定。',
      ],
      excludedReasons: [
        '排除直接购买个人代理订阅替代办公内网。',
        '排除未经授权在公司受管设备上安装第三方客户端。',
      ],
      scope: ['公司内网系统、财务/代码库访问、单位邮箱及合规远程办公'],
      nonApplicable: ['非办公个人的日常公共 Wi-Fi 防护（可在独立个人设备上单独判断）'],
      costBasis: '通常由单位承担（个人新增支出为 0 元），只需核实单位 IT 支持的客户端与设备要求。',
      verifyQuestions: ['单位是否要求专用客户端或硬件令牌？', '是否允许在个人手机或家用电脑上接入？', '是否限制与其他代理工具同时开启？'],
      nextLinks: [
        { label: '远程办公需求判断专题', href: '/use/work/' },
        { label: '企业 VPN 与个人 VPN 区别', href: '/learn/vpn/' },
        ...nextLinks,
      ],
      conflicts,
    });
  }

  // Rule 2: No clear need / rarely used and no clear pain point
  if (purpose === 'none_or_unsure' || (purpose === 'curiosity' && privacy !== 'high_audit')) {
    return buildResult('no_purchase', {
      reasons: [
        '你目前没有明确必须依赖付费网络隧道解决的问题。',
        '现代网站普遍已启用 HTTPS 传输加密，普通家庭宽带与日常浏览通常无需为“概念焦虑”提前付费。',
      ],
      excludedReasons: [
        '排除按年购买低折算价套餐（低频或无需求下容易造成未使用月份的预付浪费）。',
        '排除把营销宣称中的“绝对匿名”当作购买理由。',
      ],
      scope: ['仅浏览常规 HTTPS 网站、无跨境办公/分流需求、偶发了解概念的用户'],
      nonApplicable: ['经常在不可信公共 Wi-Fi 处理敏感操作、或有明确规则分流需求的人群'],
      costBasis: '维持 0 元支出。先记录未来 30 天实际遇到的网络阻碍次数，再决定是否按月试用或选购一次性小额方案。',
      verifyQuestions: ['你遇到的究竟是网站自身故障、本地 DNS 污染还是网络环境限制？', '如果是偶发需求，是否有无需新购服务的替代方案？'],
      nextLinks: [
        { label: '先看万字选购完全指南', href: '/guide/how-to-choose-vpn/' },
        { label: '免费与付费差异及风险', href: '/free-vs-paid/' },
        ...nextLinks,
      ],
      conflicts,
    });
  }

  // Rule 3: Specific game / single-app acceleration
  if (purpose === 'game_accel' || specificAppNeed === 'game') {
    return buildResult('specialized_accelerator', {
      reasons: [
        '联机游戏对延迟抖动、丢包与特定区服路由敏感，与通用隐私 VPN 的优化目标不同。',
        '针对特定用途的合规加速工具通常仅代理指定进程，避免拖慢本机其他流量。',
      ],
      excludedReasons: [
        '排除以高带宽标称或流媒体解锁宣传为唯一依据购买通用 VPN。',
        '排除仅看“年付月均低价”而忽略丢包率与支持区服列表。',
      ],
      scope: ['主机/PC/手游联机降延迟、单一应用链路优化'],
      nonApplicable: ['需要整机系统级隐私加密、企业内网接入或广泛网站分流规则的场景'],
      costBasis: '需核实是否支持按月/按时长暂停计费，尤其适合非每日游玩的低频玩家。',
      verifyQuestions: ['目标游戏服务器在哪个区域？', '服务是否支持按小时暂停或短期试用？', '是否明确列出主机/路由器加速方式？'],
      nextLinks: [
        { label: 'VPN 与代理/加速器区别', href: '/learn/proxy/' },
        { label: '如何科学判断速度与延迟', href: '/learn/speed/' },
        ...nextLinks,
      ],
      conflicts,
    });
  }

  // Rule 4: Proxy subscription / rule-based routing
  const wantsProxy =
    purpose === 'routing_flex' ||
    specificAppNeed === 'rules_clash' ||
    (skill === 'advanced' && privacy !== 'high_audit') ||
    (scenario === 'light' && budget === 'low' && privacy !== 'high_audit');

  if (wantsProxy && privacy !== 'high_audit') {
    const isLight = frequency === 'rare' || scenario === 'light' || scenario === 'travel';
    return buildResult('proxy_subscription', {
      reasons: [
        isLight
          ? '低频、短期出行或轻度用户若选择规则代理订阅，可重点比较「按次总量包」与「单月可购档」，减少闲置月支出。'
          : '你需要精细分流规则、多地区节点或跨平台开源客户端（如 Clash/Mihomo、sing-box）灵活性，代理订阅模型通常比封闭式商业 VPN 更匹配。',
        '代理订阅与传统商业 VPN 在协议、日志披露、审计与退款条件上差异显著，需逐项核对而非混为一谈。',
      ],
      excludedReasons: [
        '不建议在未核对客户端兼容与流量倍率前直接购买多年付套餐。',
        '若你把独立第三方安全审计作为硬性前提，则不应优先选普通代理订阅。',
      ],
      scope: ['熟悉或愿意学习客户端导入、需要按规则分流或按量低频使用的个人用户'],
      nonApplicable: ['需要官方独立安全审计报告、严格合规责任归属或完全零配置开箱体验的用户'],
      costBasis: isLight
        ? '建议在试算器中并排比较「147 元/次总量包」与「99 元/年（仅 8.25 元折算但不可单月付）」「25 元/月可单月停」的实际现金流。'
        : '按月付实付价核算试错成本；比较不同档位时必须先核对「流量倍率」「30天/自然月刷新」与「是否允许多设备同时在线」。',
      verifyQuestions: [
        '你的设备系统（' + (os || '未指定') + '）是否支持所需客户端及订阅格式？',
        '标价是否是年付折算价？是否支持单月试错？',
        '节点倍率、设备上限与退款条款是否写清？',
      ],
      nextLinks: [
        { label: 'VPN 与机场区别详解', href: '/vpn-vs-airport/' },
        { label: '轻度使用频率与成本专题', href: '/use/light/' },
        { label: '客户端选型指南', href: '/clients/' },
        ...nextLinks,
      ],
      conflicts,
    });
  }

  // Rule 5: Commercial personal VPN (default for public Wi-Fi, high privacy/audit, low skill)
  const reasons = [
    privacy === 'high_audit'
      ? '你明确看重隐私政策与独立安全审计，传统个人商业 VPN 在公开审计报告、透明条款与退款窗口方面通常更易查证。'
      : '你的核心需求偏向开箱即用的跨设备加密防护（如公共 Wi-Fi、日常多设备连接），个人商业 VPN 的客户端维护成本更低。',
  ];
  if (deviceCount === 'multi' || scenario === 'home' || scenario === 'devices') {
    reasons.push('多台设备或家庭场景需要重点区分「允许安装数量」与「同时在线数量」，部分服务商对路由器计法不同。');
  }
  if (budget === 'zero') {
    reasons.push('你勾选了零预算：建议优先关注有明确免费额度说明的合规产品，避免来源不明的“完全免费无限制”应用。');
  }

  return buildResult('commercial_vpn', {
    reasons,
    excludedReasons: [
      '排除仅靠“测速榜第一”或“无日志宣传口号”做出决定。',
      '排除忽略首付周期、续费涨价及应用商店订阅取消规则的年付冲动购买。',
    ],
    scope: ['公共网络防护、注重独立隐私审计、偏好官方统一客户端的个人或家庭用户'],
    nonApplicable: ['需要企业级单点登录合规接入的内网员工', '需要复杂自建 YAML 分流规则的进阶玩家'],
    costBasis:
      frequency === 'rare' || scenario === 'travel'
        ? '短期使用建议优先选可单月购买或确认退款条件的档位，避免年付预付款闲置。'
        : '注意区分「首期促销价」与「次年续费价」，同时核查是否通过 Apple/Google 商店扣费（影响退款渠道）。',
    verifyQuestions: [
      '是否有公开、可核对日期的第三方无日志审计报告？',
      '退款条件是 7 天/30 天还是受商店政策限制？',
      '是否支持你全部系统（' + (os || '未指定') + '）且满足同时在线设备数？',
    ],
    nextLinks: [
      { label: 'VPN 推荐与按需求筛选', href: '/vpn/' },
      { label: '隐私政策与日志审计怎么看', href: '/learn/audit/' },
      { label: '退款条件与取消续费', href: '/refund/' },
      ...nextLinks,
    ],
    conflicts,
  });
}

function buildResult(outcomeId, detail) {
  const outcome = OUTCOMES[outcomeId] || OUTCOMES.insufficient_info;
  return {
    ruleVersion: CHOOSER_RULE_VERSION,
    promoInfluence: 'none',
    outcomeId: outcome.id,
    outcomeLabel: outcome.label,
    badge: outcome.badge,
    tone: outcome.tone,
    summary: outcome.summary,
    reasons: detail.reasons || [],
    excludedReasons: detail.excludedReasons || [],
    scope: detail.scope || [],
    nonApplicable: detail.nonApplicable || [],
    costBasis: detail.costBasis || '',
    verifyQuestions: detail.verifyQuestions || [],
    nextLinks: detail.nextLinks || [],
    conflicts: detail.conflicts || [],
  };
}
