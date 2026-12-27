// =============================================================================
// ЦЕНТРАЛЕН МАНИФЕСТ И РЕГИСТЪР ЗА ЗАКОНИ И СЪДЕБНА ПРАКТИКА
// Добавянето на нов закон или практика става с нов файл в съответната папка
// и един ред в масивите `laws` или `practice` по-долу.
// =============================================================================
window.LAW_REGISTRY = window.LAW_REGISTRY || {};
window.PRACTICE_REGISTRY = window.PRACTICE_REGISTRY || {};

window.registerLaw = function (id, payload) {
  window.LAW_REGISTRY[id] = payload;
};

window.registerPractice = function (id, payload) {
  window.PRACTICE_REGISTRY[id] = payload;
};

window.LEGAL_MANIFEST = {
  categories: [
    {
      id: "pp",
      label: "ПУБЛИЧНО",
      fullLabel: "Публично право",
      description: "Конституционно, административно и публичноправно законодателство."
    },
    {
      id: "np",
      label: "НАКАЗАТЕЛНО",
      fullLabel: "Наказателно право",
      description: "Материално и процесуално наказателно законодателство."
    },
    {
      id: "gp",
      label: "ГРАЖДАНСКО",
      fullLabel: "Гражданско право",
      description: "Гражданско, облигационно, търговско, семейно, вещно и трудово законодателство."
    }
  ],

  laws: [
    // ПУБЛИЧНО ПРАВО (pp/)
    {
      id: "krb",
      category: "pp",
      abbr: "КРБ",
      name: "Конституция на Република България",
      headerTitle: "КРБ & Практика на КС",
      articleCount: 175,
      file: "pp/конституция.js"
    },
    {
      id: "apk",
      category: "pp",
      abbr: "АПК",
      name: "Административнопроцесуален кодекс",
      articleCount: 346,
      file: "pp/апк.js"
    },
    {
      id: "zann",
      category: "pp",
      abbr: "ЗАНН",
      name: "Закон за административните нарушения и наказания",
      articleCount: 114,
      file: "pp/занн.js"
    },
    {
      id: "zsv",
      category: "pp",
      abbr: "ЗСВ",
      name: "Закон за съдебната власт",
      articleCount: 561,
      file: "pp/зсв.js"
    },
    {
      id: "zbg",
      category: "pp",
      abbr: "ЗБГ",
      name: "Закон за българското гражданство",
      articleCount: 46,
      file: "pp/збг.js"
    },
    {
      id: "zgr",
      category: "pp",
      abbr: "ЗГР",
      name: "Закон за гражданската регистрация",
      articleCount: 127,
      file: "pp/згр.js"
    },
    {
      id: "zpp",
      category: "pp",
      abbr: "ЗПП",
      name: "Закон за политическите партии",
      articleCount: 50,
      file: "pp/зпп.js"
    },

    // НАКАЗАТЕЛНО ПРАВО (np/)
    {
      id: "nk",
      category: "np",
      abbr: "НК",
      name: "Наказателен кодекс",
      articleCount: 632,
      file: "np/нк.js"
    },
    {
      id: "npk",
      category: "np",
      abbr: "НПК",
      name: "Наказателно-процесуален кодекс",
      articleCount: 560,
      file: "np/нпк.js"
    },
    {
      id: "zmvr",
      category: "np",
      abbr: "ЗМВР",
      name: "Закон за Министерството на вътрешните работи",
      articleCount: 322,
      file: "np/змвр.js"
    },

    // ГРАЖДАНСКО ПРАВО (gp/)
    {
      id: "gpk",
      category: "gp",
      abbr: "ГПК",
      name: "Граждански процесуален кодекс",
      articleCount: 745,
      file: "gp/гпк.js"
    },
    {
      id: "zzd",
      category: "gp",
      abbr: "ЗЗД",
      name: "Закон за задълженията и договорите",
      articleCount: 456,
      file: "gp/ззд.js"
    },
    {
      id: "tz",
      category: "gp",
      abbr: "ТЗ",
      name: "Търговски закон",
      articleCount: 1012,
      file: "gp/тз.js"
    },
    {
      id: "sk",
      category: "gp",
      abbr: "СК",
      name: "Семеен кодекс",
      articleCount: 182,
      file: "gp/ск.js"
    },
    {
      id: "zs",
      category: "gp",
      abbr: "ЗС",
      name: "Закон за собствеността",
      articleCount: 123,
      file: "gp/зс.js"
    },
    {
      id: "kt",
      category: "gp",
      abbr: "КТ",
      name: "Кодекс на труда",
      articleCount: 511,
      file: "gp/кт.js"
    }
  ],

  courts: [
    {
      id: "КС",
      name: "Конституционен съд",
      fullName: "Конституционен съд на Република България",
      color: "#5b7cf0",
      portal: "https://www.constcourt.bg/bg/search-interpretative"
    },
    {
      id: "ВКС",
      name: "Върховен касационен съд",
      fullName: "Върховен касационен съд на Република България",
      color: "#3bb08f",
      portal: "https://www.vks.bg/"
    },
    {
      id: "ВАС",
      name: "Върховен административен съд",
      fullName: "Върховен административен съд на Република България",
      color: "#e0a93b",
      portal: "https://www.sac.government.bg/"
    }
  ],

  practice: [
    // СЪДЕБНА ПРАКТИКА (@context/laws/практика/)
    // При добавяне на нова практика от ВКС/ВАС, добавете файл и запис със съответния `court` и `lawId` (или null за обща практика).
    {
      id: "ks-krb",
      lawId: "krb",
      court: "КС",
      kind: "Тълкувателно решение",
      title: "Тълкувателни решения на Конституционния съд на РБ",
      decisionCount: 140,
      file: "практика/кс.js"
    },
    {
      id: "vks-general",
      lawId: null,
      court: "ВКС",
      kind: "Тълкувателно решение",
      title: "Тълкувателни решения и практика на ВКС",
      decisionCount: 0,
      file: "практика/вкс.js"
    },
    {
      id: "vas-general",
      lawId: null,
      court: "ВАС",
      kind: "Тълкувателно решение",
      title: "Тълкувателни решения и практика на ВАС",
      decisionCount: 0,
      file: "практика/вас.js"
    }
  ]
};
