/** Copy for the supporting pages. */
import type { ImageId } from './images';

export const platformPage = {
  title: 'One layer of intelligence above the systems you run.',
  body: 'Genstratum joins what your ERP, warehouse, transport and operational systems know, and turns it into predictions, better plans and completed work. Nothing underneath has to be replaced.',
  layers: [
    { name: 'Connect', line: 'A shared picture of the operation', text: 'Orders, stock, loads and machines are linked when they belong to the same event. A delayed truck is no longer a transport record. It is also the order, the dock and the customer waiting for it.', gives: 'One version of what is happening, with each system still in charge of its own data.' },
    { name: 'Predict', line: 'What is likely to happen next', text: 'Models compare what is happening now with how your operation has behaved before. They estimate demand, arrival times, shortages and failures, and say how confident they are.', gives: 'Time. Hours or days to choose a response while there are still several to choose from.' },
    { name: 'Optimize', line: 'The best response to it', text: 'Options are weighed against your real constraints, such as capacity, crew, cost and promised dates. When one of those moves, the plan is worked out again.', gives: 'A recommendation with its reasons and trade-offs, ready to accept, change or reject.' },
    { name: 'Act', line: 'The work that follows', text: 'Agents carry out the approved steps across teams, systems and partners: rebooking, updating, notifying and following up until the task is closed.', gives: 'Finished work, and a record of who decided what and why.' },
  ],
  connects: { title: 'It works with what you have.', body: 'Most companies already own the data they need. It is spread across systems that were never designed to share it.', items: [
    ['ERP', 'Orders, finance, purchasing and master data'], ['Warehouse management', 'Stock, locations, picking and dock activity'], ['Transport management', 'Loads, carriers, routes and schedules'], ['GPS and telematics', 'Vehicle position, trips and dwell time'], ['Business applications', 'Maintenance, quality and customer service'], ['Everyday operational data', 'Sensors, scans, gate logs and spreadsheets'],
  ] },
  start: { title: 'Start with one decision.', body: 'A large programme is not the way to find out whether this works for you. One well-chosen decision is.', steps: [
    ['Choose the decision', 'Something frequent, costly when it is late, and made today with incomplete information.'],
    ['Connect what it needs', 'Usually two or three systems. The rest can wait.'],
    ['Run it beside your team', 'The system predicts and recommends. People compare that with their own judgement, and nothing is automated yet.'],
    ['Extend what works', 'Once the recommendations have earned trust, add automation, then the next decision.'],
  ] },
};

export const capabilitiesPage = {
  title: ['Predict it.', 'Plan for it.', 'Get it done.'],
  body: 'Three capabilities that are useful on their own, and considerably more useful together.',
  foundation: { title: 'What sits underneath', body: 'All three rely on the same groundwork.', items: [
    ['Enterprise connectivity', 'We connect to the systems you have, reconcile the different names they use for the same thing, and leave each in charge of its own data.'],
    ['Supply chain visibility', 'An item keeps its identity from supplier to shelf to customer, even when it changes vehicle, building or system.'],
    ['Decision support', 'Recommendations show what they assume, what they would change and what they would cost. People accept, adjust or overrule them.'],
  ] },
};

export const aiPage = {
  title: 'Automation your operations team would sign off on.',
  body: 'In an operation, a wrong action has weight: a missed delivery, a stopped line, a truck at the wrong site. So we design the limits before we design the agent.',
  levels: { title: 'You decide how far it goes.', body: 'The level is set for each decision, not for the whole system. It can be turned down as easily as it was turned up.', options: [
    { id: 'suggest', label: 'Advise', system: ['Notices the change', 'Works out what it affects', 'Recommends a next step'], person: ['Decides', 'Tells the people involved', 'Updates the systems'], note: 'Where every decision should begin. Your team sees how good the advice is before relying on it.' },
    { id: 'approve', label: 'Act once approved', system: ['Notices the change', 'Works out what it affects', 'Prepares every follow-up', 'Carries it out after approval'], person: ['Approves, edits or rejects'], note: 'One decision for the person. The calls, bookings and records are done for them.' },
    { id: 'limits', label: 'Act within limits', system: ['Handles changes inside the limit', 'Tells the people affected', 'Records what it did and why'], person: ['Sets the limit', 'Takes everything outside it', 'Reviews the record'], note: 'For small, frequent decisions with a clear rule. Anything unusual comes back to a person.' },
  ] },
  kinds: { title: 'Different problems need different kinds of AI.', items: [
    ['Prediction', 'Estimates a time, a quantity or a risk from what is happening now and what has happened before.', 'When acting early costs less than reacting late.'],
    ['Optimization', 'Searches the possible plans for the one that best fits your constraints and priorities.', 'When there are too many combinations to compare by hand.'],
    ['Reasoning', 'Reads what does not fit in a table, such as emails, notes, documents and exceptions, and explains what it means for the plan.', 'When the reason matters as much as the number.'],
    ['Agents', 'Carry a task through several systems in the right order, and stop where a person must decide.', 'When the follow-up takes longer than the decision.'],
  ] },
  rules: { title: 'The rules we build by', items: [['It shows its reasons', 'A recommendation nobody can question is one nobody should follow.'], ['It says when it is unsure', 'Low confidence is useful information, so it is shown, not hidden.'], ['Safety stays with people', 'Those on site can see things a system cannot.'], ['Everything is recorded', 'Each action can be traced to a rule, a model or a person.']] },
};

export const industriesPage = {
  title: 'Four industries. One chain of cause and effect.',
  body: 'What happens on a production line, in a warehouse, on the road and at a supplier is one story, usually told by four systems. We work where those stories meet.',
};

export interface UseCase { id: string; name: string; area: string; image: ImageId; before: string; after: string[]; person: string }
export const useCasesPage: { title: string; body: string; note: string; items: UseCase[] } = {
  title: 'Six ordinary problems, handled earlier.',
  body: 'You will probably recognise most of these. They show how connected, predictive and automated operations are meant to work on an average Tuesday.',
  note: 'These are illustrations of how our approach works. They are not client case studies.',
  items: [
    { id: 'late', area: 'Logistics', name: 'A delivery is going to miss its slot', image: 'truckDusk', before: 'The driver knows first, the customer second, and the dock finds out when nobody arrives.', after: ['Position and traffic no longer match the plan, so the arrival time is recalculated.', 'The dock, the production order and the return load that depend on it are identified.', 'A faster route and a new slot are proposed, with the effect of each.'], person: 'Dispatch approves. The driver, the dock and the plan are updated together.' },
    { id: 'part', area: 'Manufacturing', name: 'A machine is waiting for a part', image: 'spares', before: 'Maintenance asks stores, stores asks purchasing, and purchasing asks the supplier.', after: ['A service is due, and stock of the kit it needs is below the minimum.', 'An open order for that kit is found on a vehicle already on its way.', 'The service is planned for just after the expected delivery.'], person: 'The maintenance lead confirms the new time, or pulls a kit from another site.' },
    { id: 'stockout', area: 'Supply chain', name: 'A fast-moving item is about to run out', image: 'racks', before: 'The reorder point was set last year. Nobody notices until a customer order cannot be filled.', after: ['Demand is running ahead of forecast at two locations.', 'Stock will reach zero before the next scheduled delivery.', 'A transfer and an earlier purchase order are compared on cost and timing.'], person: 'The planner picks one. The request and the supplier follow-up are prepared.' },
    { id: 'bunching', area: 'Warehouse', name: 'Too much arrives at once', image: 'yard', before: 'The queue decides the order, and the urgent load is somewhere in the middle of it.', after: ['Several arrivals are expected within the same hour.', 'Space, people and priorities are compared.', 'A new unloading sequence is proposed before the first vehicle turns in.'], person: 'The shift lead adjusts it and sends it out.' },
    { id: 'detention', area: 'Logistics', name: 'Detention charges keep adding up', image: 'port', before: 'The cost appears on an invoice weeks later, when nobody remembers what caused it.', after: ['Dwell time is predicted for each inbound vehicle.', 'Those likely to exceed their free time are flagged on arrival.', 'Slots are swapped, and the reason for each delay is recorded.'], person: 'The yard manager approves the swap, and finance has the evidence for any dispute.' },
    { id: 'mismatch', area: 'Warehouse', name: 'The count does not match the shelf', image: 'carts', before: 'Someone corrects the number, and it drifts again.', after: ['A pick fails where the system shows stock.', 'The last movements of that item are replayed.', 'A transfer that was never confirmed is the likely cause.'], person: 'Stores confirms it, and the count is corrected with its cause attached.' },
  ],
};

export const aboutPage = {
  title: 'We help operations see ahead, and act on it.',
  body: 'Genstratum is an AI software company in Chennai. We connect the systems that run factories, warehouses, fleets and supply chains, and build the intelligence that helps them forecast, optimize, coordinate and automate.',
  facts: [
    ['What we build', 'Enterprise software, predictive models and AI agents'],
    ['Who it is for', 'Manufacturing, logistics, warehousing and supply chains'],
    ['Where we are', 'Chennai, India'],
    ['Who leads it', 'Jamuna S, Founder'],
  ],
  story: { title: 'Industry has plenty of data. It rarely has one picture.', chapters: [
    ['Where we start', 'Walk through any operation and you will meet people who know exactly what is going on. They carry it in their heads, in a notebook, in a group chat. The systems around them know a great deal too, but only about themselves.'],
    ['What goes wrong', 'A truck runs late and transport knows it. The warehouse, the production planner and the customer do not. Every system did its job, and the business still lost the day.'],
    ['What we build', 'Software that joins those records, sees where things are heading and carries out the follow-up your people approve. The systems you rely on stay in place. They start working together.'],
  ] },
  value: { title: 'What changes for your business', body: 'We measure our work by what your team no longer has to chase.', today: 'Often today', then: 'With Genstratum', rows: [
    ['Forecast', 'A shortage is discovered when the shelf is empty.', 'Demand, delays and shortages are seen forming, in time to choose a response.'],
    ['Optimize', 'The morning plan is out of date by ten.', 'The plan is worked out again whenever a truck, a machine or a priority changes.'],
    ['Coordinate', 'Calls, emails and spreadsheets hold the day together.', 'Production, stores, transport and customers work from the same facts.'],
    ['Automate', 'Skilled people copy data from one system to another.', 'Agents complete the approved follow-up and keep a record of every step.'],
  ] },
  beliefs: { title: 'How we work', items: [
    ['Understand the work first', 'We look at how things are really done before suggesting how they should be. The workaround usually knows something the process does not.'],
    ['Connect before you replace', 'Most companies do not need another system of record. They need the ones they have to work together.'],
    ['Earn autonomy', 'Automation is granted one decision at a time, on evidence, by the people who answer for the outcome.'],
    ['Make it plain', 'If a shift lead cannot see why the system said something, we have not finished building it.'],
  ] },
};

export const contactPage = {
  title: 'Tell us what you wish you had known sooner.',
  body: 'A late delivery, an empty shelf, a machine that stopped. It is often the quickest way to explain where better intelligence would help.',
  topics: ['Book a demo', 'A specific operational problem', 'Connecting our existing systems', 'AI and automation', 'Something else'],
  mention: ['The decision it affects, and who makes it', 'The systems or spreadsheets involved', 'How often it happens'],
};
export const notFound = { title: 'This page has moved on.', body: 'The address does not exist, or the page has been moved. The homepage is a good place to pick up the thread.' };
