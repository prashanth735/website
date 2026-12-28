/** Homepage copy, in page order. */
import type { ImageId } from './images';

export const hero = {
  who: 'Enterprise AI for manufacturing, logistics, warehousing and supply chains',
  title: ['See what’s coming.', 'Keep operations', 'moving.'],
  body: 'Genstratum connects your ERP, warehouse and transport systems, predicts where the plan will slip, and uses AI to help your teams act before small problems become expensive disruptions.',
  primary: { label: 'Talk to our team', href: '/contact/' },
  secondary: { label: 'Explore our platform', href: '/platform/' },
  /** Drawn into the film, in its 1920 x 1080 coordinates. `at` is the point on the truck, `box` the label's x, y and width. */
  signals: [
    { name: 'Load matched to its order', text: 'ERP and warehouse agree', at: [1385, 455], stem: 'M1385 448V262', box: [1262, 178, 352] },
    { name: 'Position live', text: 'GPS and transport plan', at: [1010, 281], stem: 'M1010 274V226', box: [902, 142, 272] },
    { name: 'Late arrival predicted', text: 'New dock slot ready to approve', at: [1240, 727], stem: 'M1240 734V782', box: [1130, 782, 352], warm: true },
  ] as { name: string; text: string; at: number[]; stem: string; box: number[]; warm?: boolean }[],
};

export const statement = {
  title: 'We build AI software for the companies that make, store and move things. It works with the systems you already run.',
  items: [
    { name: 'Connect', text: 'ERP integration, warehouse management and transportation management joined in one real-time view of the operation.' },
    { name: 'Predict', text: 'Predictive intelligence for manufacturing, logistics and supply chains, so delays and shortages show up while there is still time.' },
    { name: 'Act', text: 'Decision support for your people, with agentic AI and intelligent automation to carry the follow-up through.' },
  ],
};

/** One order in eight steps. `places` are real spots in campus-wide.jpg (1400 x 608). */
export const story = {
  title: 'Follow one order through the whole operation.',
  body: 'Every step already leaves a trace in one of your systems. Put those traces together and the next problem becomes visible, along with the way around it.',
  /** What the software shows over the film: an example shipment, followed from start to finish. */
  film: {
    tag: [
      ['Order', 'Promised 10:30'], ['Loading', 'Ready to leave'], ['Carrier', 'Route set'], ['Live position', 'ETA 10:28'],
      ['One order', 'Four systems'], ['ETA', '10:28'], ['ETA 10:52', 'Comparing plans'], ['Dock 4', 'Booked 11:00'],
    ],
    door: ['Warehouse', 'Stock and picking checked'], route: 'Planned route',
    systems: [['ERP', 'Promised 10:30'], ['Warehouse', 'Dock 2 at 10:30'], ['Transport', 'Carrier and route'], ['GPS', 'On the highway']],
    dock: ['Dock 2', 'Booked 10:30', '3 trucks waiting'], late: '22 min late', free: ['Dock 4', 'Free at 11:00', 'Booked 11:00'],
    ask: 'Waiting for your approval', approved: 'Approved by your team',
    done: ['Dock slot moved to 11:00', 'Carrier told', 'Shipment updated', 'Customer message ready'],
  },
  steps: [
    { short: 'ERP', name: 'The order starts in ERP', text: 'What was promised, to whom and by when. Every other system is working toward this date.' },
    { short: 'Warehouse', name: 'The warehouse gets it ready', text: 'Stock, picking and dock times show what can really ship today, not only what the plan says.' },
    { short: 'Transport', name: 'Transport takes the load', text: 'Carrier, route and cost come from the transportation management system, tied to the same order.' },
    { short: 'GPS visibility', name: 'GPS shows where it is', text: 'Live shipment position against the plan, so nobody has to call the driver to find out.' },
    { short: 'AI intelligence', name: 'AI reads it all as one picture', text: 'Four systems, one operation. The AI understands how a change in one place affects the others.' },
    { short: 'Prediction', name: 'It sees the delay before you do', text: 'The load will miss its dock time. Your team learns this while it is still on the road.' },
    { short: 'Optimization', name: 'It works out a better plan', text: 'Routes, docks, stock and delivery promises are weighed together to find an option you can run.' },
    { short: 'Automated action', name: 'The follow-up takes care of itself', text: 'With your approval, the dock slot moves, the carrier is told and the customer hears it from you first.' },
  ],
};

export const live = {
  title: 'What your team sees when a load runs late.',
  body: 'AI-powered decision support on one screen. The delay is seen early, a better plan is ready to compare, and the follow-up is done before anyone picks up a phone.',
  steps: [
    { name: 'Connect', text: 'ERP, warehouse, transport and GPS feed one live picture of the operation.' },
    { name: 'Predict', text: 'A load is going to be late. You know while there is still time to act.' },
    { name: 'Optimize', text: 'AI compares the routes against dock, stock and delivery commitments.' },
    { name: 'Automate', text: 'Agents reroute the carrier, move the dock slot and tell the customer.' },
  ],
};

/** The operations dashboard. `lit` lists the phases (0 to 3) in which a system is being used. */
export const ops = {
  systems: [
    { name: 'ERP', holds: 'Finance and orders', short: 'Orders', lit: [0, 3] },
    { name: 'WMS', holds: 'Stock and fulfillment', short: 'Stock', lit: [0, 2, 3] },
    { name: 'TMS', holds: 'Planning and dispatch', short: 'Transport', lit: [0, 2, 3] },
    { name: 'GPS', holds: 'Location and ETA', short: 'Location', lit: [0, 1] },
  ],
  core: ['Reading four systems', 'Delay predicted', 'Finding a better plan', 'Carrying it out'],
  stock: [
    { name: 'Raw material', cover: '9 days', v: 78 },
    { name: 'Packing film', cover: '2 days', v: 24, low: true },
    { name: 'Finished goods', cover: '6 days', v: 60 },
  ],
  tasks: ['Carrier rerouted', 'Dock slot moved', 'Customer informed'],
};

export const work: { title: string; body: string; items: { name: string; visual: 'forecast' | 'network' | 'handoff' | 'rules'; line: string; text: string; does: string[]; href: string }[] } = {
  title: 'Four jobs we give to AI.',
  body: 'It reads what your systems know, works out what comes next and takes on the work that follows. Each job ends in a result you can check.',
  items: [
    { name: 'Predictive Intelligence', visual: 'forecast', href: '/capabilities/#predictive', line: 'See the problem before it reaches the floor.',
      text: 'Anticipate demand, stock shortages, delivery delays and disruption, with the reasons behind each forecast, so there is time to choose a response.',
      does: ['Delivery and supplier delays', 'Changes in demand', 'Stock and material shortages', 'Time to prepare a response'] },
    { name: 'Operational Optimization', visual: 'network', href: '/capabilities/#optimization', line: 'Find the best plan you can actually run.',
      text: 'Improve routes, capacity, production schedules and inventory decisions within your real limits: vehicles, docks, crew and promised dates.',
      does: ['Routes and loads', 'Production schedules', 'Capacity, crew and docks', 'Inventory across sites'] },
    { name: 'Agentic AI', visual: 'handoff', href: '/capabilities/#agentic', line: 'Give the follow-up to an agent.',
      text: 'AI agents coordinate tasks across connected systems and carry out multi-step workflows. They stop for approval where you say so, and record what they did.',
      does: ['Coordinates workflows across systems', 'Completes multi-step tasks', 'Watches for exceptions', 'Brings options to your team'] },
    { name: 'Intelligent Automation', visual: 'rules', href: '/ai-automation/', line: 'Stop typing the same thing twice.',
      text: 'Take repetitive work off people’s desks, from matching documents to raising reorders, so teams can respond when something changes.',
      does: ['ERP entries and approvals', 'Warehouse replenishment', 'Production handovers', 'Shipment updates and documents'] },
  ],
};

export const industryIntro = {
  title: 'Intelligence that knows your industry.',
  body: 'A late part means one thing on a production line and another at a loading dock. We build for the difference.',
  about: {
    manufacturing: 'Connect production, inventory, warehouse and logistics to plan better, reduce downtime and respond faster when something changes.',
    logistics: 'Improve shipment visibility, delivery predictions, freight planning, fleet coordination and the handling of exceptions.',
    'supply-chain': 'Anticipate demand, manage inventory, optimize replenishment and keep every link in the chain working to the same plan.',
    warehouse: 'Improve stock accuracy, space allocation, replenishment and fulfillment, with the floor ready for what arrives next.',
  } as Record<string, string>,
};

export const strategic: { title: string; body: string; items: { name: string; image: ImageId; problem: string; answer: string; href: string }[] } = {
  title: 'Strategic AI solutions',
  body: 'Five places to begin. Each one starts with a problem your team would recognize, and is built around the systems you already use.',
  items: [
    { name: 'Supply Chain Optimization', image: 'harbour', href: '/industries/#supply-chain', problem: 'Too much of the wrong stock, and none of the item a customer is waiting for.', answer: 'One replenishment plan that joins demand forecasts, stock and supplier lead times, and updates as they change.' },
    { name: 'Logistics Intelligence Platform', image: 'truckDusk', href: '/industries/#logistics', problem: 'Dispatch learns about a delay from the customer, and about detention from the invoice.', answer: 'Loads, routes, carriers and live positions on one screen, with late arrivals predicted and a better plan proposed.' },
    { name: 'Manufacturing Analytics', image: 'robot', href: '/industries/#manufacturing', problem: 'Lines stop for a missing part, or for a fault that had been giving warning for days.', answer: 'Production, maintenance and material data read together, showing what limits output now and what is about to.' },
    { name: 'Intelligent Warehouse Operations', image: 'racks', href: '/industries/#warehouse', problem: 'The system says it is in stock. The shelf says otherwise, and three trucks have arrived at once.', answer: 'Counts that explain their own differences, space assigned by how goods move, and docks sequenced before the doors open.' },
    { name: 'AI Integration and Workflow Automation', image: 'control', href: '/ai-automation/', problem: 'Skilled people spend their day copying data between systems that do not speak to each other.', answer: 'Connections between your applications, and agents that move work through them with approvals where they matter.' },
  ],
};

export const homeClosing = {
  title: 'Make your operations work smarter.',
  body: 'Connect your systems. Put AI to work. Build operations that respond intelligently to change.',
  cta: 'Talk to Genstratum',
};

export const about = {
  title: 'Industry already has the data. We help it act in time.',
  body: 'Genstratum is a technology company working on one problem: making complex industrial and business operations more intelligent, more connected and more efficient. We start with how the work is really done, and build the intelligence around it.',
  vision: 'Operations that notice a change early and respond to it as one, however many systems, sites and partners are involved.',
  mission: 'To connect the systems companies depend on, and turn what they know into earlier decisions and finished work.',
};

export const founderText = 'Jamuna founded Genstratum to bring enterprise-grade AI to the operations behind manufacturing, logistics and supply chains, combining experience in large-scale enterprise AI with a product discipline that begins with the user’s problem.';

export const closing = {
  title: 'Bring us the problem your team keeps solving by phone.',
  body: 'Tell us what happens, who gets the call and what it costs you. We will talk through what could be predicted, what could be automated and where to begin.',
  cta: 'Start a conversation',
};
