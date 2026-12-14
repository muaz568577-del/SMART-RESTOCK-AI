export const BRAND = {
  name: 'Smart Restock AI',
  tagline: 'Intelligence That Keeps Business Moving.',
  positioning: 'AI-powered demand forecasting and intelligent inventory optimization.',
  contactEmail: import.meta.env.VITE_CONTACT_EMAIL || '',
};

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
    category: 'Replenishment Engine',
    preview:
      'Continuous reorder point calibration that adapts to supplier lead times and shifting SKU velocity.',
  },
  {
    id: 'demand-prediction',
    index: '02',
    title: 'Demand Prediction',
    category: 'Forecasting Models',
    preview:
      'Multi-horizon demand modeling designed to surface inflection points early across product categories.',
  },
  {
    id: 'inventory-analytics',
    index: '03',
    title: 'Inventory Analytics',
    category: 'Operational Visibility',
    preview:
      'Unified stock health views highlighting turnover balance, excess exposure, and replenishment priority.',
  },
];
