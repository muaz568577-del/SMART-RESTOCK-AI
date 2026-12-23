export const BRAND = {
  name: 'Smart Restock AI',
  productName: 'DemandIQ Smart Restock',
  tagline: 'Stop guessing. Start restocking smarter.',
  positioning: 'AI-powered demand forecasting and intelligent inventory optimization.',
  contactEmail: 'globalsyntheticsquad@gmail.com',
};

export const CONTACT = {
  whatsappLabel: '+880 1897-981337',
  whatsappUrl: 'https://wa.me/8801897981337',
  email: 'globalsyntheticsquad@gmail.com',
  linkedin: 'https://www.linkedin.com/in/muhtadi-alam-maaz-422a04452/',
  instagram: 'https://www.instagram.com/global_synthetic_squad/',
  x: 'https://x.com/gss2k26',
};

export const SOLUTIONS_PITCH =
  'Imagine a small shop owner in Bangladesh who does not know which products to restock before Eid. Ordering too little means lost sales. Ordering too much locks up valuable cash. DemandIQ Smart Restock turns sales and stock data into clear restocking decisions: what to reorder, when, and how much.';

export const PROBLEMS = [
  {
    title: 'Stockouts and lost sales',
    text: 'When demand is higher than expected, fast-moving products run out before the next supply arrives. During Eid, Pohela Boishakh and promotions, the gap grows. Shops lose revenue and fail to meet customers.',
  },
  {
    title: 'Overstock and locked working capital',
    text: 'When a shop buys more than it needs, slow products fill the shelves and hold cash that should pay for fast sellers. Many owners cannot see which products deserve the next order.',
  },
  {
    title: 'Sales records with no clear answer',
    text: 'Many small shops already keep sales records in notebooks or spreadsheets. What they lack is a simple tool that turns those records into product-level forecasts, reorder advice and a clear view of financial risk.',
  },
];

export const CAPABILITIES = [
  {
    title: 'Simple upload and validation',
    text: 'Upload a sales CSV. DemandIQ checks missing columns, invalid dates, bad quantities and history length before analysis.',
  },
  {
    title: 'Intelligent demand forecasting',
    text: 'Holt-Winters for trend and season, Croston SBA for slow or irregular demand, and Seasonal Naive as the baseline.',
  },
  {
    title: 'Smart restock planning',
    text: 'Uses stock, forecast demand, lead time, safety stock, review period, MOQ and items on order. Gives cover days, stockout date and reorder amount.',
  },
  {
    title: 'Money at risk intelligence',
    text: 'Shows problems in taka: lost-sales exposure, lost-margin exposure and cash tied up in excess stock.',
  },
  {
    title: 'Local event-aware planning',
    text: 'An editable calendar for Eid, Pohela Boishakh and campaigns. Event uplift is estimated from your own past sales when enough history exists.',
  },
  {
    title: 'Slow and dead stock detection',
    text: 'Clear rules sort products into Fast, Healthy, Slow and Dead so owners see where cash is sleeping.',
  },
  {
    title: 'Bangla-first business advice',
    text: 'Each product gets a short advice in simple Bangla and English. No statistics degree is needed to act on it.',
  },
  {
    title: 'Transparent forecast evaluation',
    text: 'Backtests the last 28 days and reports WAPE and bias against a naive baseline, so limits are visible.',
  },
];

export const WORKFLOW = [
  {
    step: '01',
    title: 'Upload and validate',
    points: [
      'Sales CSV: date, product, qty, price',
      'Stock, cost, lead time, MOQ',
      'Bad columns, dates and quantities are flagged',
    ],
  },
  {
    step: '02',
    title: 'Forecast each product',
    points: [
      'Holt-Winters for trend and season',
      'Croston SBA for slow, irregular demand',
      'Seasonal Naive as the baseline',
    ],
  },
  {
    step: '03',
    title: 'Test and plan restock',
    points: [
      'Backtest on the last 28 days',
      'WAPE and bias compared with the baseline',
      'Cover days, stockout date, reorder amount',
    ],
  },
  {
    step: '04',
    title: 'Show risk and action',
    points: [
      'Lost sales, lost margin, cash tied up',
      'Event uplift from your own sales history',
      'Clear Bangla and English advice',
    ],
  },
];

export const SERVICES_CARDS = [
  {
    id: 'ai-demand-forecasting',
    index: '01',
    title: 'AI Demand Forecasting',
    summary:
      'Anticipate SKU-level demand shifts and seasonal patterns before stockouts or overstock occur.',
  },
  {
    id: 'smart-inventory-optimization',
    index: '02',
    title: 'Smart Inventory Optimization',
    summary:
      'Align stock levels across locations with real-time velocity, lead times, and replenishment constraints.',
  },
  {
    id: 'predictive-sales-analytics',
    index: '03',
    title: 'Predictive Sales Analytics',
    summary:
      'Turn historical order flows and emerging demand signals into clear operational foresight.',
  },
  {
    id: 'intelligent-restock-recommendations',
    index: '04',
    title: 'Intelligent Restock Recommendations',
    summary:
      'Surface timely reorder quantities and prioritization guidance for every inventory decision.',
  },
];

export const WORK_SHOWCASE = [
  {
    id: 'smart-restocking',
    index: '01',
    title: 'Smart Restocking',
    category: 'Replenishment engine',
    preview:
      'A ranked reorder list for every product, built from forecast, cover days, lead time and MOQ.',
    details: [
      'DemandIQ compares the demand forecast with stock on hand, supplier lead time, safety stock, review period and minimum order quantity.',
      'Each product gets a clear status (Critical, Soon, OK, Overstock or Dead), a stockout date and a recommended order amount and date.',
      'The owner works from one short list instead of checking every product by hand.',
    ],
  },
  {
    id: 'demand-prediction',
    index: '02',
    title: 'Demand Forecasting',
    category: 'Forecasting models',
    preview:
      'Product-level forecasts that are tested against real history before a shop trusts them.',
    details: [
      'Sales records are organised into daily demand per product. Holt-Winters, Croston SBA and Seasonal Naive estimate the next 60 days.',
      'The last 28 days are held back as a test. WAPE and forecast bias show how the chosen model compares with the naive baseline.',
      'Where the model supports it, the forecast comes with an 80% uncertainty range, so the plan shows its limits.',
    ],
  },
  {
    id: 'money-at-risk',
    index: '03',
    title: 'Money at Risk',
    category: 'Financial risk view',
    preview:
      'Inventory problems are shown in taka, not only in charts: what a stockout costs and what dead stock holds.',
    details: [
      'Lost-sales exposure is the revenue linked to demand the shop may not be able to meet.',
      'Lost-margin exposure is the profit missing from those lost sales.',
      'Cash tied up is the capital sitting in excess or slow-moving stock. Together they show where to act first.',
    ],
  },
];

/* Routes that already exist in src/App.tsx. The landing page links to them. */
export const APP_LINKS = [
  { label: 'Dashboard', to: '/app', desc: 'Overview of sales, stock and restock needs.' },
  { label: 'Forecast', to: '/app/forecast', desc: 'Demand forecast for each product.' },
  { label: 'Restock', to: '/app/restock', desc: 'Ranked reorder list with order dates.' },
  { label: 'Money at Risk', to: '/app/money-at-risk', desc: 'Stockout cost and cash tied up in taka.' },
  { label: 'Stock Health', to: '/app/stock-health', desc: 'Stock status for every product.' },
  { label: 'Events', to: '/app/events', desc: 'Discounts, sales and expiry events.' },
  { label: 'Upload CSV', to: '/app/upload', desc: 'Upload sales and stock data.' },
  { label: 'Settings', to: '/app/settings', desc: 'Shop type, categories and planning settings.' },
  { label: 'Store', to: '/store', desc: 'Storefront, product pages and cart.' },
  { label: 'Docs', to: '/docs', desc: 'Pitch deck and product documentation.' },
];
