/** What Genstratum does: used by the homepage, Platform, Capabilities and Industries. */
import type { ImageId } from './images';

export const solutions = [
  { id: 'predictive', visual: 'forecast' as const, name: 'Predictive Intelligence', line: 'Know where the plan will break before it does.',
    body: 'We use AI to forecast demand, inventory, delays and disruptions across your operation, so you can act before they reach a customer or a margin.',
    detail: 'A forecast is only useful if people can judge it. Ours arrive with a likely range and the factors behind them, tied to the orders, loads and stock they affect.',
    covers: ['Demand by product, site and customer', 'Stock-outs and excess inventory', 'Late shipments and missed slots', 'Equipment and supply disruption'] },
  { id: 'optimization', visual: 'network' as const, name: 'Operational Optimization', line: 'Keep the plan at its best as conditions change.',
    body: 'Routes, capacity, resources and SLAs are continuously re-optimized to raise throughput, cut waste and get more deliveries out on time.',
    detail: 'Most plans are good at six in the morning and wrong by ten. We work within your real constraints, such as vehicle hours, dock slots, crew and promised dates, and recalculate when one of them moves.',
    covers: ['Route and load planning', 'Dock, line and labour capacity', 'Resource allocation across sites', 'Service levels against cost'] },
  { id: 'agentic', visual: 'handoff' as const, name: 'Agentic AI', line: 'Let the follow-up finish itself.',
    body: 'Intelligent agents coordinate tasks, decisions and workflows across your teams, systems and partners, within limits you set.',
    detail: 'After every decision comes an hour of calls, emails and re-keying. Agents take on that work step by step, stop where a person must decide, and keep a record of everything they did.',
    covers: ['Supplier and carrier follow-up', 'Exception handling across teams', 'Updates in more than one system', 'Approvals and escalations'] },
];

export const services: { name: string; image: ImageId; does: string; solves: string; matters: string }[] = [
  { name: 'Supply Chain Optimization', image: 'racks', does: 'Links demand forecasts, stock positions and supplier lead times into one replenishment plan that updates as they change.',
    solves: 'Too much of the wrong stock, and none of the item a customer is waiting for.', matters: 'Working capital goes where it is needed, and promised dates hold.' },
  { name: 'Logistics Intelligence Platform', image: 'truckDusk', does: 'Brings loads, routes, carriers and dock schedules together, predicts late arrivals and recommends the better plan.',
    solves: 'Freight cost and detention charges that only become visible on the invoice.', matters: 'Dispatch spends its day on the few loads that need attention.' },
  { name: 'Manufacturing Analytics Suite', image: 'robot', does: 'Connects production, maintenance and material data to show what is limiting output and what is about to.',
    solves: 'Lines that stop for a missing part or a fault that gave warning.', matters: 'Planners protect the schedule rather than rebuild it.' },
];

export interface Industry { id: string; name: string; short: string; image: ImageId; line: string; intro: string; focus: { name: string; text: string }[] }
export const industries: Industry[] = [
  { id: 'manufacturing', name: 'Manufacturing Intelligence', short: 'Manufacturing', image: 'production', line: 'Protect the schedule, not just the machine.',
    intro: 'A production plan depends on materials, machines, people and trucks that are all managed somewhere else. We bring agentic AI, predictive analytics and intelligent automation to the points where those plans meet.',
    focus: [
      { name: 'Production planning', text: 'Re-sequence orders when material, capacity or priorities change.' },
      { name: 'Inventory shortages', text: 'See which orders a missing component puts at risk, while there is time to source it.' },
      { name: 'Operational downtime', text: 'Spot early signs of failure and plan service around production.' },
      { name: 'Warehouse and logistics', text: 'Match line-side supply and dispatch to what the line is really doing.' },
    ] },
  { id: 'logistics', name: 'Logistics Intelligence', short: 'Logistics', image: 'truckCity', line: 'Spend less time chasing trucks.',
    intro: 'Freight margins disappear in small amounts: an hour at a gate, a half-empty return, a delay nobody passed on. We make those visible early enough to do something about them.',
    focus: [
      { name: 'Freight cost', text: 'Compare carriers, loads and routes on their full cost.' },
      { name: 'Detention charges', text: 'Predict dwell time and move slots before the clock starts.' },
      { name: 'Shipment visibility', text: 'One arrival time that dispatch, dock and customer can all use.' },
      { name: 'Delivery delays', text: 'Know which deliveries will be late, and which of them matter most.' },
      { name: 'Transportation planning', text: 'Build plans around real capacity, then adjust them during the day.' },
    ] },
  { id: 'supply-chain', name: 'Supply Chain Intelligence', short: 'Supply chain', image: 'harbour', line: 'Hold the right stock, for the right reason.',
    intro: 'Safety stock is often the price of not knowing. When demand, supply and movement are read together, you can carry less of it and still keep your promises.',
    focus: [
      { name: 'Demand forecasting', text: 'Forecast by product, location and customer, with a range you can plan against.' },
      { name: 'Stock-out prediction', text: 'Find the items that will run out before their next delivery.' },
      { name: 'Inventory levels', text: 'Set targets from actual lead times and variability, not last year’s rule.' },
      { name: 'Replenishment planning', text: 'Turn forecasts into orders that suppliers and warehouses can handle.' },
      { name: 'End-to-end visibility', text: 'Follow an order from supplier to customer without switching systems.' },
    ] },
  { id: 'warehouse', name: 'Warehouse Intelligence', short: 'Warehouse', image: 'carts', line: 'A floor that is ready for what arrives next.',
    intro: 'A warehouse feels every change made upstream. We connect it to what is on the way, so space, stock and people are in place before the doors open.',
    focus: [
      { name: 'Inventory visibility', text: 'Trust the count, and trace a difference back to its cause.' },
      { name: 'Stock allocation', text: 'Assign stock to orders by priority and due date, not by who asked first.' },
      { name: 'Space optimization', text: 'Place goods by how they move, and free up space ahead of a peak.' },
      { name: 'Automated replenishment', text: 'Refill pick locations before a picker finds them empty.' },
      { name: 'Workflow intelligence', text: 'See where work queues up, and rebalance during the shift.' },
    ] },
];
