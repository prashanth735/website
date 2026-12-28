/**
 * Image library. Every picture is requested by slot name through <Art id="...">.
 * Masters live in src/assets/images: already cropped for one subject and graded to match each other.
 *   tone   average colour, shown in the frame until the picture has loaded
 *   focus  object-position on wide screens / narrow screens, chosen so the subject survives the crop
 */
import type { ImageMetadata } from 'astro';
import truckDawn from '@/assets/images/truck-dawn.jpg';
import truckDusk from '@/assets/images/truck-dusk.jpg';
import truckCity from '@/assets/images/truck-city.jpg';
import viaduct from '@/assets/images/viaduct.jpg';
import openRoad from '@/assets/images/open-road.jpg';
import roadBend from '@/assets/images/road-bend.jpg';
import aerial from '@/assets/images/aerial.jpg';
import campus from '@/assets/images/campus.jpg';
import shipmentDock from '@/assets/images/shipment-dock.jpg';
import campusWide from '@/assets/images/campus-wide.jpg';
import harbour from '@/assets/images/harbour.jpg';
import port from '@/assets/images/port.jpg';
import yard from '@/assets/images/yard.jpg';
import control from '@/assets/images/control.jpg';
import production from '@/assets/images/production.jpg';
import robot from '@/assets/images/robot.jpg';
import carts from '@/assets/images/carts.jpg';
import racks from '@/assets/images/racks.jpg';
import spares from '@/assets/images/spares.jpg';
import factory from '@/assets/images/factory.jpg';
import introFirst from '@/assets/images/intro-first.jpg';
import heroStill from '@/assets/images/hero-still.jpg';
import platformCore from '@/assets/images/platform-core.png';
import predictNow from '@/assets/images/predict-now.jpg';
import workOptimize from '@/assets/images/work-optimize.jpg';
import workAgents from '@/assets/images/work-agents.jpg';
import workAutomate from '@/assets/images/work-automate.jpg';

export interface Slot { src: ImageMetadata; alt: string; tone: string; focus: [wide: string, narrow: string] }
export const images = {
  introFirst: { src: introFirst, tone: '#3b3a44', focus: ['50% 0%', '100% 0%'], alt: 'A truck far away on a wet mountain highway at sunset.' },
  heroStill: { src: heroStill, tone: '#5f667a', focus: ['50% 0%', '100% 0%'], alt: 'A container truck on a wet highway at sunset, with a city on the horizon.' },
  platformCore: { src: platformCore, tone: 'transparent', focus: ['50% 50%', '50% 50%'], alt: 'Models of an office, a warehouse, storage racks, trucks and a plant around a glass core.' },
  predictNow: { src: predictNow, tone: '#0b1d3f', focus: ['50% 50%', '50% 50%'], alt: 'A logistics network, half as it is now and half as projected light.' },
  truckDawn: { src: truckDawn, tone: '#5f667a', focus: ['62% 50%', '56% 50%'], alt: 'A container truck on a wet highway at sunrise, with a city on the horizon.' },
  truckDusk: { src: truckDusk, tone: '#474a57', focus: ['62% 50%', '60% 50%'], alt: 'A truck carrying a blue container along a mountain highway at dusk.' },
  truckCity: { src: truckCity, tone: '#5c708c', focus: ['44% 50%', '42% 50%'], alt: 'A container truck on a highway in golden light, mountains behind it.' },
  viaduct: { src: viaduct, tone: '#6f5a50', focus: ['50% 60%', '72% 50%'], alt: 'A highway viaduct curving above a misty valley at sunrise.' },
  openRoad: { src: openRoad, tone: '#645753', focus: ['46% 50%', '45% 50%'], alt: 'An empty road winding into the hills as the sun comes up.' },
  roadBend: { src: roadBend, tone: '#68524b', focus: ['50% 60%', '70% 50%'], alt: 'A wet mountain road bending towards the sunrise.' },
  aerial: { src: aerial, tone: '#4f4f51', focus: ['50% 60%', '62% 50%'], alt: 'Roads, rail, warehouses and a container port seen from the air at dusk.' },
  // Drawings are laid over these two in the photograph's own coordinates, so both must stay centred.
  campus: { src: campus, tone: '#5d636c', focus: ['50% 50%', '50% 50%'], alt: 'A highway curving past warehouses, a rail line and a container port at dusk.' },
  shipmentDock: { src: shipmentDock, tone: '#85868a', focus: ['50% 42%', '42% 46%'], alt: 'A blue container truck crosses the yard of a distribution center in late afternoon light, on its way to a free dock.' },
  campusWide: { src: campusWide, tone: '#5d636c', focus: ['50% 50%', '50% 50%'], alt: 'A plant, warehouses, a freight train, trucks and a container port at dusk.' },
  harbour: { src: harbour, tone: '#706766', focus: ['58% 50%', '62% 50%'], alt: 'A container port with cranes and a ship alongside at dusk.' },
  port: { src: port, tone: '#53525c', focus: ['42% 60%', '40% 60%'], alt: 'Container trucks leave a port terminal as a gantry crane lifts a container.' },
  yard: { src: yard, tone: '#6f635b', focus: ['45% 50%', '45% 50%'], alt: 'A truck and forklifts work at the loading docks of a distribution yard.' },
  control: { src: control, tone: '#645e57', focus: ['30% 50%', '28% 50%'], alt: 'A supervisor in a safety vest looks out over a loading yard from the control desk.' },
  production: { src: production, tone: '#4d4a4a', focus: ['50% 60%', '50% 70%'], alt: 'Robot arms weld parts on a production line while operators watch the floor.' },
  robot: { src: robot, tone: '#4a4136', focus: ['30% 50%', '30% 50%'], alt: 'A robot arm places machined parts on a production line.' },
  carts: { src: carts, tone: '#626059', focus: ['55% 60%', '52% 60%'], alt: 'Automated carts carry cartons through a sunlit warehouse lined with racking.' },
  racks: { src: racks, tone: '#5c6b8e', focus: ['40% 50%', '42% 50%'], alt: 'Automated carts move cartons past pallet racking.' },
  spares: { src: spares, tone: '#614b38', focus: ['50% 50%', '50% 50%'], alt: 'Machined fittings, hoses and filters on a workbench.' },
  factory: { src: factory, tone: '#5b5d56', focus: ['50% 55%', '40% 50%'], alt: 'An industrial hall with a production line, automated carts and racking.' },
  // Homepage, "Four jobs" section.
  workOptimize: { src: workOptimize, tone: '#756e6b', focus: ['50% 50%', '50% 60%'], alt: 'A planner at a control desk overlooks a production line, loading docks and the road to the port.' },
  workAgents: { src: workAgents, tone: '#506a97', focus: ['55% 50%', '58% 50%'], alt: 'An AI layer linked to a warehouse, trucks and a port, with automated carts and a conveyor in the foreground.' },
  workAutomate: { src: workAutomate, tone: '#5e615a', focus: ['40% 60%', '20% 50%'], alt: 'A robot arm handles machined parts while automated carts carry cartons across the floor.' },
} satisfies Record<string, Slot>;
export type ImageId = keyof typeof images;
