/* Compliance and disclosures: what an AMFI / SEBI audit looks for, in one place the investor can read.
   Registration and contact details are the ones published at investaajforkal.com (checked 18 Dec 2026).
   Opens from Profile > Disclosures. Built on the small toolkit that flows.js shares (flows.kit). */
(function () {
  const kit = window.flows && window.flows.kit;
  if (!kit) return;
  const { open, h, card, rows, note } = kit;

  const RISK = 'Mutual Fund investments are subject to market risks. Read all scheme related documents carefully.';
  const PAST = 'Past performance may or may not be sustained in the future.';
  window.COMPLIANCE_TEXT = { risk: RISK, past: PAST };

  // One place for the distributor's own details, so a real deployment changes only this block.
  const D = {
    name: 'Invest Aaj For Kal Edutech Pvt. Ltd.',
    arn: 'ARN-266556',
    reg: '23 Mar 2023',
    mfValid: '23 Mar 2026 to 22 Mar 2029',
    sifValid: '23 Sep 2025 to 22 Sep 2028',
    euin: 'E17806 (Pankaj Ladha)',
    apmi: 'APRN01657, valid till 20 Nov 2027',
    cin: 'U80301RJ2021PTC077481',
    pan: 'AAGCI3512A',
    gstin: '08AAGCI3512A1Z5',
    office: '20 A, Talwandi, Kota, Rajasthan 324005',
    email: 'info@investaajforkal.com',
    phone: '+91 63775 09995',
    officer: 'Mr. Hitendra Nayak',
    gEmail: 'grievance@investaajforkal.com',
    gPhone: '+91 70145 18764',
    hours: 'Mon to Sat, 10 am to 6 pm',
    site: 'investaajforkal.com',
    reviewed: '18 Dec 2026',
    version: '1.1'
  };


  const SCALE = [['Low', 1], ['Low to Moderate', 2], ['Moderate', 3], ['Moderately High', 4], ['High', 5], ['Very High', 6]];

  // Each page: a lead line, optional facts (label and value rows), then sections of short points.
  const PAGES = [
    {
      id: 'distributor', title: 'Who we are', sub: 'ARN, EUIN and registration',
      lead: 'We are an AMFI registered mutual fund distributor. We are not a SEBI registered investment adviser.',
      facts: [['Company', D.name], ['AMFI registration (ARN)', D.arn], ['First registered', D.reg], ['Mutual fund ARN valid', D.mfValid],
        ['SIF distributor valid', D.sifValid], ['EUIN', D.euin], ['APMI registration', D.apmi], ['CIN', D.cin], ['PAN', D.pan], ['GSTIN', D.gstin],
        ['Registered office', D.office], ['Email', D.email], ['Phone', D.phone]],
      sections: [
        ['What this means', [
          'We distribute schemes of the fund houses we are empanelled with. We do not manage your money.',
          'We do not give personalised advice for a fee and we never promise or guarantee returns.',
          'For personalised advice, please consult a SEBI registered investment adviser.',
          'You can check our ARN on the AMFI website (amfiindia.com) under Find a distributor.']],
        ['Stock broking', [
          'We are an authorised person of Zerodha Broking Ltd. (SEBI: INZ000031633). NSE AP code AP2516003263, MCX AP code MCX/AP/175209.',
          'Stock broking and trading are carried out by Zerodha Broking Ltd. under SEBI regulations. This app offers mutual funds only.']],
        ['How to pay safely', [
          'Pay only through the app, in favour of the scheme or fund house. Never pay in cash or to a person.',
          'The EUIN printed on your order shows which employee assisted you. An order without assistance carries no EUIN.']],
        ['Liability', ['Invest Aaj For Kal Edutech Pvt. Ltd. accepts no liability for losses arising from reliance on this app or our services.']]
      ]
    },
    {
      id: 'commission', title: 'Commission and plans', sub: 'Trail commission, Regular plans',
      lead: 'We distribute Regular Plans only. The fund house pays us a trail commission. You pay us no fee.',
      facts: [['Equity', '0.40% to 1.60% a year'], ['Passive', '0.10% to 0.65% a year'], ['Hybrid', '0.35% to 1.10% a year'],
        ['Debt', '0.10% to 0.65% a year'], ['Liquid', '0.03% to 0.18% a year']],
      sections: [
        ['Trail commission', [
          'The ranges above are indicative, as a share of the amount invested each year. They cover all the fund houses we work with. The exact rate depends on the fund house and the scheme.',
          'Scheme wise commission is published on ' + D.site + ' and updated every quarter, as AMFI requires.',
          'The fund house pays it from the scheme\'s base expense ratio. It does not add to your cost. It is already in the NAV.']],
        ['What we do not take', [
          'We take only trail commission. No upfront commission, no incentive commission and no one-time payment from any fund house.',
          'No gifts, trips or other benefits from any fund house that could create a conflict of interest.',
          'Our scheme recommendations are never based on commission rates.']],
        ['Regular and Direct plans', [
          'Regular Plans include the distributor\'s commission. Direct Plans have no distributor commission and a lower expense ratio.',
          'We do not offer Direct Plans. You can invest in them directly through a fund house website or app.',
          'Your Consolidated Account Statement from CAMS or KFintech shows the actual commission paid to us.']]
      ]
    },
    {
      id: 'risk', title: 'Risk and returns', sub: 'Riskometer and warnings', scale: true,
      lead: RISK,
      sections: [
        ['Read this before you invest', [
          PAST,
          'Returns are not guaranteed. You can lose some or all of the money you invest.',
          'Scheme returns shown here are sample figures for the demo and are not a forecast.',
          'Debt funds are not risk free. Their value changes with interest rates and the credit quality of what they hold.',
          'Specialised investment fund strategies carry higher risk, including loss of capital. Read all strategy documents before you invest.']],
        ['Riskometer', [
          'SEBI requires every scheme to show a riskometer with six levels, from Low to Very High. It is reviewed every month.',
          'The level of each scheme is in its factsheet and Scheme Information Document.',
          'The risk labels in this app (Conservative to Very Aggressive) are simple tags to help you compare. The official riskometer in the scheme documents is the one that applies.']],
        ['Your risk profile', [
          'Set yours under Profile > Risk profile. It is a guide to your comfort with ups and downs and it is not advice.']]
      ]
    },
    {
      id: 'documents', title: 'Scheme documents', sub: 'SID, SAI, KIM and factsheets',
      lead: 'Every scheme has statutory documents. Please read them before you invest.',
      facts: [['SID', 'Scheme Information Document'], ['SAI', 'Statement of Additional Information'], ['KIM', 'Key Information Memorandum'],
        ['Factsheet', 'Monthly, with portfolio and riskometer'], ['Annual report', 'Yearly, with audited accounts']],
      sections: [
        ['Where to find them', [
          'On the fund house website and at amfiindia.com, free of charge.',
          'NAVs are published on amfiindia.com every business day.',
          'Fund houses also disclose each scheme portfolio every month.']],
        ['What they tell you', [
          'Investment objective, asset mix and strategy.',
          'Expense ratio, exit load and minimum amounts.',
          'Fund manager, benchmark, riskometer and who the scheme suits.']]
      ]
    },
    {
      id: 'charges', title: 'Charges and rules', sub: 'Cut-off, load, duty and tax',
      lead: 'The main costs and timings that apply to an order.',
      facts: [['Expense ratio', 'Charged daily inside the NAV'], ['Exit load', 'As per each scheme, see its SID'],
        ['Stamp duty', '0.005% on purchases'], ['Cut-off time', 'Generally 3:00 pm; earlier for liquid funds'],
        ['Redemption credit', 'Within 3 working days, as the scheme states']],
      sections: [
        ['Expense ratio', ['The yearly cost of running a scheme, as a share of its assets. SEBI sets the upper limits.', 'You do not pay it separately. It is already reflected in the NAV.']],
        ['Exit load', ['A charge when you redeem within a set period. Many equity schemes charge 1% in the first year, but each scheme has its own rule.']],
        ['Stamp duty', ['Charged by the government at 0.005% on every purchase, including SIP instalments and switch-ins.', 'It is deducted from the amount, and units are allotted for the rest.']],
        ['NAV and cut-off', [
          'An order placed before the cut-off, with money received, gets that day\'s NAV. After the cut-off it gets the next business day\'s NAV.',
          'Orders on holidays and weekends are treated as the next business day.']],
        ['SIP', [
          'A SIP is a way to invest a fixed amount regularly. It does not guarantee profit or protect against loss.',
          'Units are bought at the NAV of each instalment date. You can pause or stop a SIP at any time.',
          'A few failed instalments in a row can cancel the SIP, as set by the fund house.']],
        ['Tax', ['Gains from mutual funds are taxed as per the law at the time. Please speak to a tax adviser. Your statements are under Profile > Reports.']]
      ]
    },
    {
      id: 'kyc', title: 'KYC, FATCA and nominee', sub: 'Before and after you invest',
      lead: 'These are one-time requirements that apply to every investor.',
      sections: [
        ['KYC', [
          'KYC is mandatory before your first investment. It is valid across all SEBI registered intermediaries.',
          'Your status shows on your Profile. You can also check it with a KYC registration agency using your PAN.',
          'Tell us when your address, mobile number or email changes.']],
        ['FATCA and CRS', ['You must declare your country of tax residence. This is a legal requirement for all investors.']],
        ['Nomination', [
          'SEBI requires you to either name a nominee or choose to opt out in writing.',
          'A nominee makes it simpler for your family to claim the units. Please review it from time to time.']],
        ['Keep your account safe', [
          'We never ask for your OTP, PIN or password by call, message or email. Never share them.',
          'Check your monthly consolidated account statement and report anything you do not recognise.']]
      ]
    },
    {
      id: 'grievance', title: 'Complaints', sub: 'Grievance officer and escalation', steps: true,
      lead: 'If something goes wrong, you can take it up the ladder below.',
      facts: [['Grievance officer', D.officer], ['Email', D.gEmail], ['Phone', D.gPhone], ['Office hours', D.hours],
        ['We acknowledge', 'Within 3 working days'], ['We resolve', 'Within 7 working days']],
      sections: [],
      stepList: [
        ['Level 1: Grievance officer', 'Write or call ' + D.officer + ' above. Every complaint gets a reference number. We acknowledge in 3 working days and resolve in 7. If we need longer, we tell you the new date.'],
        ['Level 2: Principal officer', 'If not resolved, write to Mr. Pankaj Ladha, Director, at ' + D.email + '. Resolution within 14 working days.'],
        ['Level 3: The fund house', 'Still open after 14 days? Contact the investor relations team of the fund house concerned.'],
        ['Level 4: SEBI SCORES', 'If not resolved with the fund house in 30 days, file at scores.sebi.gov.in.'],
        ['Level 5: Smart ODR', 'For mediation and arbitration, use the online dispute resolution portal at smartodr.in.']
      ],
      tail: ['You can also write to us at ' + D.office + ', or visit during office hours.', 'We keep complaint records for at least 5 years.', 'Report suspected fraud at cybercrime.gov.in or call 1930.']
    },
    {
      id: 'charter', title: 'Investor charter', sub: 'Your rights, and Dos and Don\'ts',
      lead: 'What you can expect from us, and what we ask of you.',
      sections: [
        ['Your rights', [
          'Clear, correct and timely information about every product, cost and risk.',
          'Fair treatment, with no pressure and no misleading claims.',
          'Statements, confirmations and a simple way to complain.',
          'Privacy and safe handling of your data.']],
        ['Your responsibilities', [
          'Give true and complete details, and keep them up to date.',
          'Read the scheme documents and understand the risk before you invest.',
          'Check that your distributor is registered, and report anything unauthorised at once.']],
        ['Do', [
          'Match your investments to your goals and your risk profile.',
          'Keep your nominee and contact details current.',
          'Invest only through registered intermediaries and official channels.']],
        ['Do not', [
          'Pay in cash or in anyone\'s personal name.',
          'Share your OTP, PIN or password with anyone.',
          'Believe promises of assured or very high returns.',
          'Invest on tips from social media or messaging groups.']]
      ]
    },
    {
      id: 'privacy', title: 'Privacy and terms', sub: 'Your data, and how to use the app',
      lead: 'How this app treats your information and how it may be used.',
      sections: [
        ['In this demo', [
          'Everything you see and enter stays on this phone: your orders, cart, risk profile and settings. Nothing is sent anywhere.',
          'The app has no network access in this version.',
          'It never asks for your camera, location, contacts or files. Notifications are optional.']],
        ['In a live version', [
          'We would collect only what the law requires to open and run your account, such as PAN, KYC details and bank account.',
          'You would see the purpose before you agree, and the data would be kept only as long as the rules require.',
          'Under the Digital Personal Data Protection Act, 2023 you may ask to see, correct or erase your data, and complain to us if you are not satisfied.']],
        ['Terms of use', [
          'The app shares information about mutual funds. It is not an offer, a solicitation or advice.',
          'Please read the scheme documents and, if needed, speak to a qualified adviser before you decide.',
          'Fund names and logos belong to their owners and are shown only to identify the schemes.',
          'Our full privacy policy and terms of use are published at ' + D.site + '.']]
      ]
    },
    {
      id: 'demo', title: 'About this app', sub: 'Sample data and version',
      lead: 'This is a demonstration version. Fund figures and orders are samples.',
      facts: [['Disclosures version', D.version], ['Last reviewed', D.reviewed], ['Source of details', D.site]],
      sections: [
        ['What is sample', [
          'Every fund figure, NAV, return, holding, order, investor name and amount is made up for the demo.',
          'No money moves and no order reaches any fund house.']],
        ['What is real', [
          'The registration, commission and complaint details in these pages are the ones we publish at ' + D.site + '.',
          'If they change on the website, they must be updated here too.']],
        ['For an auditor', [
          'Each requirement and where it appears in the app is listed under Audit checklist.']]
      ]
    }
  ];

  // The checklist: requirement, then where it is shown.
  const CHECKLIST = [
    ['Risk statement on every investing screen', 'Scheme page, Review screens, Disclosures'],
    ['Past performance warning', 'Scheme page, Risk and returns'],
    ['Distributor ARN, EUIN, NISM, office', 'Who we are'],
    ['Not an investment adviser; no assured returns', 'Who we are, Risk and returns'],
    ['Commission and Direct or Regular disclosure', 'Commission and plans'],
    ['Riskometer (six levels) and how to read it', 'Risk and returns'],
    ['Scheme documents (SID, SAI, KIM, factsheet)', 'Scheme documents'],
    ['Expense ratio, exit load, stamp duty, cut-off', 'Charges and rules'],
    ['KYC, FATCA and nomination', 'KYC, FATCA and nominee'],
    ['Grievance officer and escalation to SCORES and Smart ODR', 'Complaints'],
    ['Investor charter and Dos and Don\'ts', 'Investor charter'],
    ['Privacy, data and terms', 'Privacy and terms'],
    ['Demo notice, version and review date', 'About this app']
  ];

  const list = items => h('ul', { className: 'cp-list' }, ...items.map(text => h('li', null, text)));
  const section = ([title, items]) => h('section', { className: 'cp-sec' }, h('h2', null, title), list(items));

  function scaleView() {
    return h('div', { className: 'cp-scale', role: 'img', 'aria-label': 'SEBI riskometer levels: ' + SCALE.map(s => s[0]).join(', ') },
      ...SCALE.map(([label, n]) => h('span', { className: 'cp-step', style: '--n:' + n }, h('i', null), h('small', null, label))));
  }

  function showPage(page) {
    open(page.title, () => [
      h('p', { className: 'flow-lead' }, page.lead),
      page.scale ? scaleView() : null,
      page.facts ? card(rows(page.facts)) : null,
      page.stepList ? h('ol', { className: 'cp-steps' }, ...page.stepList.map(([title, text]) => h('li', null, h('strong', null, title), h('span', null, text)))) : null,
      ...page.sections.map(section),
      page.tail ? list(page.tail) : null,
      h('p', { className: 'cp-risk' }, RISK)
    ]);
  }

  function showChecklist() {
    open('Audit checklist', () => [
      h('p', { className: 'flow-lead' }, 'What the rules ask for, and where to see it in this app.'),
      card(h('dl', { className: 'flow-rows cp-check' }, ...CHECKLIST.map(([need, where]) => h('div', null, h('dt', null, need), h('dd', null, where))))),
      note('Disclosures version ' + D.version + ', reviewed ' + D.reviewed + '.')
    ]);
  }

  function compliance() {
    const byId = id => PAGES.find(p => p.id === id);
    const row = (title, sub, fn) => {
      const b = h('button', { type: 'button', className: 'cp-row' }, h('span', { className: 'cp-copy' }, h('strong', null, title), h('small', null, sub)), h('i', { className: 'cp-go', 'aria-hidden': 'true' }));
      b.addEventListener('click', () => { if (window.sfx) window.sfx('tap'); fn(); });
      return b;
    };
    const page = id => { const p = byId(id); return row(p.title, p.sub, () => showPage(p)); };
    const group = (label, ...rows) => h('section', { className: 'cp-group' }, h('h3', null, label), h('div', { className: 'cp-list2' }, ...rows));
    const idCard = h('button', { type: 'button', className: 'cp-id' },
      h('span', { className: 'cp-id-top' }, h('small', null, 'AMFI registered mutual fund distributor'), h('i', { className: 'cp-go', 'aria-hidden': 'true' })),
      h('strong', { className: 'cp-id-arn' }, D.arn),
      h('span', { className: 'cp-id-name' }, D.name),
      h('span', { className: 'cp-id-grid' },
        h('span', null, h('small', null, 'Valid till'), h('b', null, '22 Mar 2029')),
        h('span', null, h('small', null, 'Registered'), h('b', null, D.reg)),
        h('span', null, h('small', null, 'EUIN'), h('b', null, 'E17806'))));
    idCard.addEventListener('click', () => { if (window.sfx) window.sfx('tap'); showPage(byId('distributor')); });
    open('Disclosures', () => [
      idCard,
      h('p', { className: 'cp-risk-line' }, RISK + ' ' + PAST),
      group('About us', page('distributor'), page('commission')),
      group('Before you invest', page('risk'), page('documents'), page('charges'), page('kyc')),
      group('If something goes wrong', page('grievance')),
      group('Your rights and your data', page('charter'), page('privacy')),
      group('For auditors', page('demo'), row('Audit checklist', 'Each requirement and where to see it', showChecklist)),
      h('p', { className: 'cp-src' }, 'Details as published at ' + D.site + ', version ' + D.version + ', reviewed ' + D.reviewed)
    ]);
  }

  // The same warning sits at the foot of every scheme page, with a way into the full disclosures.
  const body = document.querySelector('#schemeDetailsPage .scheme-details-body');
  if (body && !body.querySelector('.cp-disc')) {
    const link = h('button', { type: 'button', className: 'cp-disc-link' }, 'Read all disclosures');
    link.addEventListener('click', compliance);
    body.append(h('div', { className: 'cp-disc' }, h('p', null, RISK + ' ' + PAST), link));
  }

  window.flows.compliance = compliance;
  window.flows.complianceText = window.COMPLIANCE_TEXT;
})();
