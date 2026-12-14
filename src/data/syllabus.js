import { Atom, FlaskConical, Dna, Gauge, Flame, History, Trophy, BatteryLow, BatteryMedium, BatteryFull } from "lucide-react";

const PHYSICS_UNITS = [
  ["Mechanics", ["Units and Measurements", "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion", "Work, Energy, and Power", "System of Particles and Rotational Motion", "Gravitation", "Mechanical Properties of Solids", "Mechanical Properties of Fluids"]],
  ["Thermal Physics", ["Thermal Properties of Matter", "Thermodynamics", "Kinetic Theory"]],
  ["Oscillations & Waves", ["Oscillations", "Waves"]],
  ["Electrostatics & Current Electricity", ["Electric Charges and Fields", "Electrostatic Potential and Capacitance", "Current Electricity"]],
  ["Magnetism & Electromagnetism", ["Moving Charges and Magnetism", "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current", "Electromagnetic Waves"]],
  ["Optics", ["Ray Optics and Optical Instruments", "Wave Optics"]],
  ["Modern Physics", ["Dual Nature of Radiation and Matter", "Atoms", "Nuclei", "Semiconductor Electronics: Materials, Devices and Simple Circuits"]],
  ["Practical Skills", ["Experimental Skills (Includes Vernier Calipers, Screw Gauge, etc.)"]],
];

const CHEMISTRY_UNITS = [
  ["Physical Chemistry", ["Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements and Periodicity in Properties", "Chemical Bonding and Molecular Structure", "Chemical Thermodynamics", "Equilibrium", "Redox Reactions", "Solutions", "Electrochemistry", "Chemical Kinetics"]],
  ["Inorganic Chemistry", ["The d- and f-Block Elements", "Coordination Compounds"]],
  ["Organic Chemistry", ["Some Basic Principles of Organic Chemistry", "Hydrocarbons", "Purification and Characterisation of Organic Compounds", "Haloalkanes and Haloarenes", "Alcohols, Phenols and Ethers", "Aldehydes, Ketones and Carboxylic Acids", "Amines", "Biomolecules"]],
  ["Practical Chemistry", ["Principles Related to Practical Chemistry"]],
];

const BIOLOGY_UNITS = [
  ["Diversity in Living World", ["The Living World", "Biological Classification", "Plant Kingdom", "Animal Kingdom"]],
  ["Structural Organisation", ["Morphology of Flowering Plants", "Anatomy of Flowering Plants", "Structural Organisation in Animals"]],
  ["Cell Biology & Biomolecules", ["Cell: The Unit of Life", "Biomolecules", "Cell Cycle and Cell Division"]],
  ["Plant Physiology", ["Photosynthesis in Higher Plants", "Respiration in Plants", "Plant Growth and Development"]],
  ["Human Physiology", ["Breathing and Exchange of Gases", "Body Fluids and Circulation", "Excretory Products and their Elimination", "Locomotion and Movement", "Neural Control and Coordination", "Chemical Coordination and Integration"]],
  ["Reproduction", ["Sexual Reproduction in Flowering Plants", "Human Reproduction", "Reproductive Health"]],
  ["Genetics & Evolution", ["Principles of Inheritance and Variation", "Molecular Basis of Inheritance", "Evolution"]],
  ["Biology in Human Welfare", ["Human Health and Disease", "Microbes in Human Welfare"]],
  ["Biotechnology", ["Biotechnology: Principles and Processes", "Biotechnology and its Applications"]],
  ["Ecology", ["Organisms and Populations", "Ecosystem", "Biodiversity and Conservation"]],
];

const SUBJECT_META = {
  physics: { key: "physics", name: "Physics", icon: Atom, color: "#4FA8E0", units: PHYSICS_UNITS, defaultMinPerQ: 1.5, defaultMinPerPct: 2.5 },
  chemistry: { key: "chemistry", name: "Chemistry", icon: FlaskConical, color: "#E8B84B", units: CHEMISTRY_UNITS, defaultMinPerQ: 1.5, defaultMinPerPct: 3 },
  biology: { key: "biology", name: "Biology", icon: Dna, color: "#3ECF8E", units: BIOLOGY_UNITS, defaultMinPerQ: 1.2, defaultMinPerPct: 3 },
};
const SUBJECT_LIST = Object.values(SUBJECT_META);

const ACCENTS = [
  { name: "Violet", value: "#7C6FEE" }, { name: "Gold", value: "#E8B84B" },
  { name: "Emerald", value: "#3ECF8E" }, { name: "Sky", value: "#4FA8E0" }, { name: "Rose", value: "#E8618C" },
];

const STATUS_COLOR = {
  "Not Started": "#5C5C66", "Theory": "#4FA8E0", "Practice": "#E8B84B",
  "Revision": "#9A90F5", "Exam Ready": "#F0B24A", "Mastered": "#3ECF8E", "Completed": "#3ECF8E",
};

const MODE_INFO = {
  Normal: { color: "#4FA8E0", icon: Gauge, blurb: "Balanced pace across your started chapters." },
  "Catch-up": { color: "#F2665A", icon: Flame, blurb: "Homework and mandatory backlog take priority." },
  Revision: { color: "#9A90F5", icon: History, blurb: "A test is close — revision is the focus." },
  Mastery: { color: "#3ECF8E", icon: Trophy, blurb: "Core work is strong. Pushing confidence and mastery resources." },
};

const PRIORITY_WEIGHT = { mandatory: 3, recommended: 2, mastery: 1 };
const PRIORITY_COLOR = { mandatory: "#F2665A", recommended: "#F0B24A", mastery: "#3ECF8E" };
const PRIORITY_LABEL = { mandatory: "Mandatory", recommended: "Recommended", mastery: "Mastery" };
const PRIORITY_ORDER = ["mandatory", "recommended", "mastery"];

const ENERGY_CONFIG = {
  Low: { maxTasks: 3, sizeFactor: 0.55, allowMastery: false },
  Medium: { maxTasks: 5, sizeFactor: 1, allowMastery: false },
  High: { maxTasks: 8, sizeFactor: 1.6, allowMastery: true },
};
const ENERGY_ICON = { Low: BatteryLow, Medium: BatteryMedium, High: BatteryFull };

export {
  PHYSICS_UNITS,
  CHEMISTRY_UNITS,
  BIOLOGY_UNITS,
  SUBJECT_META,
  SUBJECT_LIST,
  ACCENTS,
  STATUS_COLOR,
  MODE_INFO,
  PRIORITY_WEIGHT,
  PRIORITY_COLOR,
  PRIORITY_LABEL,
  PRIORITY_ORDER,
  ENERGY_CONFIG,
  ENERGY_ICON,
};
