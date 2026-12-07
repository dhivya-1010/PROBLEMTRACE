import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

if (process.env.NODE_ENV === "production") {
  console.error("[Seed] Refusing to run development seed script in production.");
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const FORCE = process.argv.includes("--force");

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d) => new Date(now - d * 24 * 3600 * 1000).toISOString();

async function fileHasRecords(filePath) {
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const trimmed = raw.trim();
    if (!trimmed) return false;
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

async function writeAtomic(fileName, data) {
  const filePath = path.join(DATA_DIR, fileName);
  const tmpPath = path.join(DATA_DIR, `.${fileName}.${process.pid}.tmp`);
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2) + "\n", "utf8");
  await fs.rename(tmpPath, filePath);
}

async function seed() {
  await fs.mkdir(DATA_DIR, { recursive: true });

  if (!FORCE) {
    const existingUsers = await fileHasRecords(path.join(DATA_DIR, "users.json"));
    const existingPosts = await fileHasRecords(path.join(DATA_DIR, "posts.json"));
    if (existingUsers || existingPosts) {
      console.log(
        "[Seed] Existing data detected in data/*.json. Skipping to avoid overwriting records. Pass --force to re-seed."
      );
      return;
    }
  }

  const seedTimestamp = daysAgo(5);

  // 1. Seed Users
  const users = [
    {
      id: crypto.randomUUID(),
      userCode: "USR-000001",
      name: "Dr. Dhivya Raman",
      handle: "@dhivya_research",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=240&auto=format&fit=crop&q=80",
      role: "Principal Research Fellow",
      institution: "Delft Center for Verifiable Engineering",
      bio: "Designing verifiable open hardware and passive thermal systems. Investigating phase-change dynamics for off-grid healthcare cold-chains. Every solution should leave evidence.",
      location: "Delft, Netherlands · Global Commons",
      github: "github.com/dhivya-raman",
      linkedin: "linkedin.com/in/dhivya-raman",
      skills: [
        "Thermal Dynamics",
        "Phase-Change Materials",
        "Sensorless Diagnostics",
        "Formal Verification",
        "Clean-Tech Hardware",
        "ISO-13485",
      ],
      verified: true,
      followersCount: 1420,
      followingCount: 384,
      problemsCount: 1,
      projectsCount: 8,
      solutionsCount: 23,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000002",
      name: "Alex Rivera",
      handle: "@arivera_marine",
      avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
      role: "Ocean Systems Engineer",
      institution: "Scripps Marine Institute",
      bio: "Hydro-kinetic turbine telemetry and non-invasive acoustic condition monitoring.",
      location: "San Diego, CA & Orkney, UK",
      github: "github.com/alex-rivera-marine",
      linkedin: "linkedin.com/in/alex-rivera-marine",
      skills: ["DigitalTwin", "SignalProcessing", "MarineRobotics"],
      verified: true,
      followersCount: 640,
      followingCount: 190,
      problemsCount: 1,
      projectsCount: 3,
      solutionsCount: 9,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000003",
      name: "Dr. Kenji Sato",
      handle: "@kenji_sato_semis",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
      role: "Advanced Microfabrication Lead",
      institution: "Tokyo Tech Nanotech Center",
      bio: "Waterless semiconductor fabrication and supercritical fluid wafer processing.",
      location: "Tokyo, Japan",
      github: "",
      linkedin: "",
      skills: ["Semiconductors", "SupercriticalFluids", "AtomicForceMicroscopy"],
      verified: true,
      followersCount: 980,
      followingCount: 210,
      problemsCount: 1,
      projectsCount: 4,
      solutionsCount: 15,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000004",
      name: "Sarah Lin",
      handle: "@sarahlin_bio",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
      role: "Biomaterials Architect",
      institution: "Circular Bio-Foundry",
      bio: "Biodegradable agricultural barrier films and marine-sourced polymer composites.",
      location: "Singapore & Nairobi",
      github: "",
      linkedin: "",
      skills: ["Biomaterials", "FoodSecurity", "Chitosan"],
      verified: true,
      followersCount: 1210,
      followingCount: 305,
      problemsCount: 1,
      projectsCount: 5,
      solutionsCount: 11,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000005",
      name: "Dr. Aris Thorne",
      handle: "@aris_h2",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      role: "Electrochemical Systems Fellow",
      institution: "Imperial Energy Futures",
      bio: "Selective ion-exchange membranes for direct seawater green hydrogen production.",
      location: "London, UK · Aberdeen Offshore",
      github: "",
      linkedin: "",
      skills: ["GreenHydrogen", "MembraneScience", "Electrocatalysis"],
      verified: true,
      followersCount: 870,
      followingCount: 165,
      problemsCount: 1,
      projectsCount: 4,
      solutionsCount: 8,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000006",
      name: "Dr. Maya Patel",
      handle: "@mayapatel_md",
      avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&auto=format&fit=crop&q=80",
      role: "Clinical Neuroengineer",
      institution: "Oxford Neuroengineering Labs",
      bio: "Non-invasive bedside neuro-monitoring and phased-array diagnostic acoustics.",
      location: "Oxford, UK · John Radcliffe Hospital",
      github: "",
      linkedin: "",
      skills: ["Neurotech", "AcousticBeamforming", "BiomedicalOptics"],
      verified: true,
      followersCount: 1540,
      followingCount: 280,
      problemsCount: 1,
      projectsCount: 6,
      solutionsCount: 14,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000007",
      name: "Dr. Tarek Mansour",
      handle: "@tarek_solar",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
      role: "Photovoltaic Materials Fellow",
      institution: "KAUST Clean Energy Research",
      bio: "Sub-ambient passive radiative cooling coatings for hyper-arid PV arrays.",
      location: "Thuwal, Saudi Arabia",
      github: "",
      linkedin: "",
      skills: ["RadiativeCooling", "SolarEnergy", "AtmosphericOptics"],
      verified: true,
      followersCount: 910,
      followingCount: 142,
      problemsCount: 1,
      projectsCount: 3,
      solutionsCount: 10,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000008",
      name: "Capt. Nora Sterling",
      handle: "@nora_ocean",
      avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80",
      role: "Autonomous Ocean Systems Lead",
      institution: "Woods Hole Oceanographic Inst.",
      bio: "Long-endurance autonomous underwater gliders and non-toxic hull defense.",
      location: "Woods Hole, MA · North Atlantic",
      github: "",
      linkedin: "",
      skills: ["AutonomousGliders", "AcousticCavitation", "CFD"],
      verified: true,
      followersCount: 730,
      followingCount: 195,
      problemsCount: 1,
      projectsCount: 5,
      solutionsCount: 7,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000009",
      name: "Dr. Felix Hoffmann",
      handle: "@felix_nano",
      avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
      role: "Interconnect Thermal Architect",
      institution: "IMEC Nano-Interconnect Center",
      bio: "Phonon transport and atomic layer deposition for sub-2nm GAA nanosheets.",
      location: "Leuven, Belgium",
      github: "",
      linkedin: "",
      skills: ["Semiconductors", "GateAllAround", "ALD"],
      verified: true,
      followersCount: 1120,
      followingCount: 220,
      problemsCount: 1,
      projectsCount: 4,
      solutionsCount: 12,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000010",
      name: "Dr. Amini Ndung'u",
      handle: "@amini_carbon",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      role: "Geochemical Ecology Lead",
      institution: "East African Mineral Commons",
      bio: "Enhanced silicate weathering and durable geochemical carbon mineralization.",
      location: "Nairobi & Rift Valley, Kenya",
      github: "",
      linkedin: "",
      skills: ["EnhancedWeathering", "CarbonRemoval", "Geochemistry"],
      verified: true,
      followersCount: 1890,
      followingCount: 410,
      problemsCount: 1,
      projectsCount: 7,
      solutionsCount: 16,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000011",
      name: "Marcus Vance",
      handle: "@m_vance",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      role: "Senior Thermal Analyst @ MIT",
      institution: "MIT Energy Lab",
      bio: "Cryogenic and passive latent-heat thermal simulation and structural FEA.",
      location: "Cambridge, MA",
      github: "",
      linkedin: "",
      skills: ["ThermalFEA", "Cryogenics", "UltrasonicSealing"],
      verified: true,
      followersCount: 4800,
      followingCount: 310,
      problemsCount: 0,
      projectsCount: 6,
      solutionsCount: 19,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000012",
      name: "Dr. Elena Rostova",
      handle: "@elena_chem",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      role: "Materials Scientist @ ETH Zurich",
      institution: "ETH Zurich",
      bio: "Bio-derived eutectic phase change synthesis and calorimetry.",
      location: "Zurich, Switzerland",
      github: "",
      linkedin: "",
      skills: ["PhaseChangeMaterials", "Calorimetry", "BioEsters"],
      verified: true,
      followersCount: 3200,
      followingCount: 275,
      problemsCount: 0,
      projectsCount: 5,
      solutionsCount: 17,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
    {
      id: crypto.randomUUID(),
      userCode: "USR-000013",
      name: "Chen Wei",
      handle: "@chen_dsp",
      avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80",
      role: "Signal Processing Lead",
      institution: "Imperial College London",
      bio: "Spectral harmonic diagnostics and acoustic signal separation.",
      location: "London, UK",
      github: "",
      linkedin: "",
      skills: ["SignalProcessing", "FFT", "Acoustics"],
      verified: true,
      followersCount: 1900,
      followingCount: 205,
      problemsCount: 0,
      projectsCount: 3,
      solutionsCount: 11,
      createdAt: seedTimestamp,
      updatedAt: seedTimestamp,
    },
  ];

  const byHandle = new Map(users.map((u) => [u.handle, u]));

  // 2. Seed Posts (Normalized with authorId only)
  const posts = [
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@dhivya_research").id,
      category: "Energy Storage · Healthcare",
      status: "Open",
      title: "Low-Cost Thermal Storage for Off-Grid Clinics",
      description:
        "We are developing a 100% passive vaccine storage vault capable of sustaining 2°C to 8°C internal temperature for 72+ continuous hours under 45°C ambient heat. CDEV radar matched this with a 2019 aerospace phase-change thermal pack. Seeking mechanical & thermal engineers to test local bio-wax composite matrices.",
      image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "Cross-sectional thermal finite-element analysis of PCM barrier and vacuum insulation matrix under 45°C boundary flux.",
      skills: ["#ThermalDynamics", "#PhaseChangeMaterials", "#WHO-PQS", "#CAD", "#LowCostManufacturing"],
      constraints: [
        { label: "Target Duration", value: "72 Hours", status: "ok" },
        { label: "Ambient Temp", value: "-5°C to 48°C", status: "ok" },
        { label: "Max Unit Cost", value: "< $45 USD", status: "warn" },
        { label: "Power Draw", value: "0 Watts (Passive)", status: "ok" },
      ],
      cdevMatch: { score: 94, reference: "Delft Aerospace PCM Pack (2019)", targetId: "cdev" },
      location: "Delft, Netherlands · Global Field Sites",
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@aris_h2").id,
      category: "CleanTech · Hydrogen",
      status: "Exploring",
      title: "Zero-Degradation Anion Exchange Membrane for Seawater Electrolyzers",
      description:
        "Direct seawater electrolysis creates catastrophic chloride oxidation (hypochlorite pitting) that destroys catalytic anode coatings within 200 operating hours. We are synthesizing a quaternized polysulfone membrane with selective sulfate-anion exclusion. Seeking electrochemists to test 1000h chronopotentiometry traces under industrial current densities.",
      image: "https://images.unsplash.com/photo-1509391365360-2e959784a276?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "Electrochemical impedance spectroscopy (EIS) Nyquist plot of functionalized ionomer under variable saline boundary conditions.",
      skills: ["#GreenHydrogen", "#MembraneScience", "#Electrocatalysis", "#Chronopotentiometry", "#CleanTech"],
      constraints: [
        { label: "Chloride Overpotential", value: "> 480 mV", status: "ok" },
        { label: "Operating Life", value: "> 5,000 Hours", status: "ok" },
        { label: "Energy Efficiency", value: "> 74% LHV", status: "warn" },
        { label: "Noble Metal Load", value: "< 0.1 mg/cm²", status: "ok" },
      ],
      cdevMatch: { score: 88, reference: "PEM Fuel Cell Fluoropolymer Barrier (2020)", targetId: "cdev" },
      location: "London, UK · Aberdeen Offshore",
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@arivera_marine").id,
      category: "Marine · Robotics",
      status: "Exploring",
      title: "Predictive Maintenance for Tidal Turbines Without Submerged Sensors",
      description:
        "Submerged tidal turbine gearboxes in high-salinity marine channels degrade rapidly. Saltwater destroys contact strain gauges within 6 months. We need to infer rotor cavitation and structural fatigue strictly through grid-side generator electrical frequency distortion and acoustic surface hydrophones.",
      image: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "Offshore tidal current array testbed in Orkney Islands. Wave energy spectra mapped against generator torque anomalies.",
      skills: ["#DigitalTwin", "#SignalProcessing", "#MarineRobotics", "#FFT", "#PredictiveMaintenance"],
      constraints: [
        { label: "Submerged Sensors", value: "0 allowed", status: "ok" },
        { label: "Detection Lead Time", value: "> 14 Days", status: "ok" },
        { label: "False Positive Rate", value: "< 1.5%", status: "warn" },
      ],
      cdevMatch: { score: 82, reference: "Vestas Wind Aero-Flutter Model (2018)", targetId: "cdev" },
      location: "San Diego, CA & Orkney, UK",
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@mayapatel_md").id,
      category: "Biomedical · Neurotech",
      status: "Open",
      title: "Non-Invasive Intracranial Pressure Monitoring via Transorbital Ultrasound",
      description:
        "Current traumatic brain injury (TBI) intracranial pressure (ICP) tracking requires surgical burr-hole skull trephination with an 8% nosocomial infection hazard. We are adapting phased-array acoustic beamforming to monitor optic nerve sheath diameter (ONSD) pulsation passively with 0.1mm acoustic resolution through the closed eyelid.",
      image: "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "B-mode transorbital ultrasound sonogram isolating retrobulbar optic nerve sheath pulsation waveforms.",
      skills: ["#Neurotech", "#AcousticBeamforming", "#BiomedicalOptics", "#ISO14971", "#NonInvasiveICP"],
      constraints: [
        { label: "Measurement Drift", value: "< 1.0 mmHg/24h", status: "ok" },
        { label: "Acoustic Power", value: "< 720 mW/cm² (FDA)", status: "ok" },
        { label: "Temporal Resolution", value: "> 60 Hz", status: "ok" },
        { label: "Operator Training", value: "< 15 Mins", status: "warn" },
      ],
      cdevMatch: { score: 92, reference: "Ophthalmic Doppler Flow Velocimetry (2016)", targetId: "cdev" },
      location: "Oxford, UK · John Radcliffe Hospital",
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@tarek_solar").id,
      category: "Energy Storage · CleanTech",
      status: "In Validation",
      title: "Sub-Ambient Passive Radiative Sky Cooling Film for Desert PV Farms",
      description:
        "Solar modules installed in hyper-arid desert zones lose 0.45% conversion yield per °C rise above 25°C, frequently sustaining 68°C mid-day operating peaks. We synthesized a micro-porous silica-PDMS polymeric film that emits strongly in the 8-13μm atmospheric window, dropping panel surface temperature by 9.4°C under 1000 W/m² peak desert insolation.",
      image: "https://images.unsplash.com/photo-1508873696983-2df5293cb325?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "FTIR hemispherical emissivity spectrum showing 94.6% selective emission inside the sky transparency band.",
      skills: ["#RadiativeCooling", "#SolarEnergy", "#Microcomposites", "#AtmosphericOptics", "#CleanEnergy"],
      constraints: [
        { label: "Sky Window Emissivity", value: "> 0.94", status: "ok" },
        { label: "Solar Transmittance", value: "> 91%", status: "ok" },
        { label: "Temperature Drop", value: "-9.4°C Noon", status: "ok" },
        { label: "Sand Abrasion Durability", value: "> 8 Years", status: "warn" },
      ],
      cdevMatch: { score: 85, reference: "Deep-Space Satellite Thermal Radiator (2015)", targetId: "cdev" },
      location: "Thuwal, Saudi Arabia",
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(8),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@kenji_sato_semis").id,
      category: "Semiconductors · Green Chem",
      status: "In Validation",
      title: "Waterless Organic Residue Cleansing for 300mm Wafers",
      description:
        "Semiconductor foundries consume millions of gallons of ultrapure water daily just for photoresist stripping. Our team adapted an supercritical CO2 extraction technique originally developed for pharmaceutical decaffeination. Initial AFM scans show 0.02 particles/cm² residual defect density.",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "AFM topography scan of treated silicon surface showing sub-nanometer roughness after scCO2 treatment.",
      skills: ["#Semiconductors", "#SupercriticalFluids", "#ZeroWater", "#AtomicForceMicroscopy"],
      constraints: [
        { label: "Water Usage", value: "0 Liters", status: "ok" },
        { label: "Throughput", value: "60 Wafers/hr", status: "ok" },
        { label: "Max Surface Temp", value: "< 75°C", status: "ok" },
      ],
      cdevMatch: { score: 76, reference: "Pharma Supercritical CO2 Extraction (2014)", targetId: "cdev" },
      location: "Tokyo, Japan",
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@nora_ocean").id,
      category: "Marine & Robotics",
      status: "Open",
      title: "Acoustic Cavitation Biofouling Defense for Deep Autonomous Gliders",
      description:
        "Autonomous underwater gliders deployed on 180-day ocean basin transects accumulate tubeworm and diatom biofilms, penalizing hydrodynamic lift-to-drag ratios by 42%. Toxic cuprous biocides are prohibited in marine preserves. We designed a 28kHz pulsed piezoceramic hull transducer that prevents settlement with under 320mW average electrical consumption.",
      image: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "Computational fluid dynamics (CFD) model of glider laminar boundary layer displacement under biofouling drag.",
      skills: ["#AutonomousGliders", "#AcousticCavitation", "#Piezoelectric", "#MarineRobotics", "#CFD"],
      constraints: [
        { label: "Average Power Budget", value: "< 320 mW", status: "ok" },
        { label: "Depth Rating", value: "> 2,500 Meters", status: "ok" },
        { label: "Biofilm Prevention", value: "> 95%", status: "ok" },
        { label: "Acoustic Noise", value: "< 110 dB re 1μPa", status: "ok" },
      ],
      cdevMatch: { score: 79, reference: "Ultrasonic Phacoemulsification Transducer (2013)", targetId: "cdev" },
      location: "Woods Hole, MA · North Atlantic",
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@sarahlin_bio").id,
      category: "Materials · Agriculture",
      status: "Solved",
      title: "Chitosan-Lignin Biodegradable Barrier for Fresh Produce",
      description:
        "Successfully validated! We replaced synthetic polyethylene wax coatings on citrus fruits with an ocean-sourced chitosan + upcycled lignin nanocomposite. Extended shelf life by 19 days under ambient sub-Saharan conditions with 100% soil biodegradability in 28 days.",
      image: "https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "High-resolution SEM micrograph of cross-linked biopolymer coating resisting fungal hyphae penetration.",
      skills: ["#Biomaterials", "#FoodSecurity", "#Chitosan", "#Upcycling", "#DegradablePackaging"],
      constraints: [
        { label: "PFAS / Plastics", value: "0%", status: "ok" },
        { label: "Shelf Life Gain", value: "+19 Days", status: "ok" },
        { label: "Soil Decomposition", value: "28 Days", status: "ok" },
      ],
      cdevMatch: { score: 91, reference: "Chitosan Surgical Hemostatic Bandage (2017)", targetId: "cdev" },
      location: "Singapore & Nairobi",
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@felix_nano").id,
      category: "Semiconductors",
      status: "In Validation",
      title: "Phonon Heat Dissipation in Sub-2nm Gate-All-Around Nanosheets",
      description:
        "At the 2nm transistor node, phonon acoustic boundary scattering causes localized self-heating hotspots exceeding 125°C in silicon channels, triggering electro-migration breakdown. We adapted atomic layer deposition (ALD) of isotopically pure Boron Arsenide (BAs) films achieving 1,300 W/mK thermal conductivity directly at the gate dielectric interface.",
      image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "Cross-sectional TEM of stacked nanosheet FET architecture illustrating 3.2nm conformal heat spreader layer.",
      skills: ["#Semiconductors", "#GateAllAround", "#PhononScattering", "#ALD", "#ThermalDissipation"],
      constraints: [
        { label: "Max Channel Temp", value: "< 85°C", status: "ok" },
        { label: "Film Thickness", value: "< 4.0 nm", status: "ok" },
        { label: "Gate Parasitic C", value: "< 1.5%", status: "ok" },
        { label: "Conformal Step Coverage", value: "> 98%", status: "warn" },
      ],
      cdevMatch: { score: 83, reference: "Diamond Heat Spreaders for GaN Amplifiers (2017)", targetId: "cdev" },
      location: "Leuven, Belgium",
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      id: crypto.randomUUID(),
      authorId: byHandle.get("@amini_carbon").id,
      category: "Materials & Ag · CleanTech",
      status: "Solved",
      title: "Accelerated Mineral Carbonation of Basalt Dust for Soil Remineralization",
      description:
        "Successfully proven across 42 hectares of smallholder maize farms: By milling ultra-mafic nickel and basalt mining tailings to 45μm particle size, soil moisture drives accelerated silicate weathering. Sequestered 0.42 tons of atmospheric CO2 permanently per ton of rock dust applied, while lifting crop yields by 18.6% through bioavailable magnesium and silica.",
      image: "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1000&auto=format&fit=crop&q=80",
      imageCaption: "X-ray powder diffraction (XRD) proof trace documenting stable calcium-magnesium carbonate mineral precipitation.",
      skills: ["#EnhancedWeathering", "#CarbonRemoval", "#SoilRemineralization", "#XRD", "#Geochemistry"],
      constraints: [
        { label: "Permanence Guarantee", value: "> 1,000 Years", status: "ok" },
        { label: "CO2 Uptake Yield", value: "0.42 t CO2 / t rock", status: "ok" },
        { label: "Yield Increase", value: "+18.6%", status: "ok" },
        { label: "Heavy Metal Leaching", value: "0.0 ppm (WHO compliant)", status: "ok" },
      ],
      cdevMatch: { score: 96, reference: "Peridotite Carbon Mineralization Kinetics (2019)", targetId: "cdev" },
      location: "Nairobi & Rift Valley, Kenya",
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
  ];

  // 3. Seed Comments (Normalized with postId and authorId)
  const comments = [
    {
      id: crypto.randomUUID(),
      postId: posts[0].id,
      authorId: byHandle.get("@m_vance").id,
      text: "The paraffin wax latent heat curve matches the 72h requirement, but watch for volume expansion during phase transitions. Have you modeled 15% elastomeric expansion margins?",
      likes: 14,
      createdAt: hoursAgo(1),
      updatedAt: hoursAgo(1),
    },
    {
      id: crypto.randomUUID(),
      postId: posts[0].id,
      authorId: byHandle.get("@elena_chem").id,
      text: "We tested a coconut oil-derived bio-ester eutectic mix in our Zurich chamber last month. Enthalpy reached 214 kJ/kg at 4.2°C melting point. Happy to share telemetry into your project room!",
      likes: 22,
      createdAt: new Date(now - 38 * 60 * 1000).toISOString(),
      updatedAt: new Date(now - 38 * 60 * 1000).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      postId: posts[1].id,
      authorId: byHandle.get("@m_vance").id,
      text: "The sulfate-anion exclusion mechanism is brilliant. Are you observing any local boundary pH spikes near the cathode interface?",
      likes: 11,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: crypto.randomUUID(),
      postId: posts[2].id,
      authorId: byHandle.get("@chen_dsp").id,
      text: "Grid frequency harmonics (specifically 3rd & 5th order sidebands) correlate tightly with eccentric rotor friction. Check IEEE PES 2021 paper #489.",
      likes: 9,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
  ];

  // 4. Seed Likes (Unique per postId + userId)
  const likes = [];
  const dhivya = byHandle.get("@dhivya_research");
  const allOtherUsers = users.filter((u) => u.id !== dhivya.id);

  // Dhivya liked posts 2, 3 (UI index), 6, 7, 9 (matches mockPosts initial states)
  const dhivyaLikedIndices = [2, 3, 6, 7, 9];
  for (const idx of dhivyaLikedIndices) {
    likes.push({
      id: crypto.randomUUID(),
      postId: posts[idx].id,
      userId: dhivya.id,
      createdAt: hoursAgo(1),
    });
  }

  // Add realistic baseline likes across posts from other researchers
  posts.forEach((post, pIdx) => {
    const numLikes = Math.min(allOtherUsers.length, 3 + ((pIdx * 2) % 7));
    for (let i = 0; i < numLikes; i++) {
      const liker = allOtherUsers[(pIdx + i) % allOtherUsers.length];
      if (!likes.some((l) => l.postId === post.id && l.userId === liker.id)) {
        likes.push({
          id: crypto.randomUUID(),
          postId: post.id,
          userId: liker.id,
          createdAt: hoursAgo(2),
        });
      }
    }
  });

  // 5. Seed Bookmarks for primary user (matches mockPosts initial isSaved states)
  const dhivyaSavedIndices = [0, 1, 4, 5, 7, 8, 9];
  const bookmarks = dhivyaSavedIndices.map((idx) => ({
    id: crypto.randomUUID(),
    postId: posts[idx].id,
    userId: dhivya.id,
    createdAt: hoursAgo(1),
  }));

  // 6. Seed Follows (UUID relationships)
  const marcus = byHandle.get("@m_vance");
  const elena = byHandle.get("@elena_chem");
  const alex = byHandle.get("@arivera_marine");
  const kenji = byHandle.get("@kenji_sato_semis");

  const follows = [
    { id: crypto.randomUUID(), followerId: dhivya.id, followingId: marcus.id, createdAt: daysAgo(2) },
    { id: crypto.randomUUID(), followerId: dhivya.id, followingId: elena.id, createdAt: daysAgo(1) },
    { id: crypto.randomUUID(), followerId: elena.id, followingId: dhivya.id, createdAt: daysAgo(1) },
    { id: crypto.randomUUID(), followerId: marcus.id, followingId: dhivya.id, createdAt: daysAgo(1) },
    { id: crypto.randomUUID(), followerId: alex.id, followingId: dhivya.id, createdAt: hoursAgo(6) },
    { id: crypto.randomUUID(), followerId: kenji.id, followingId: elena.id, createdAt: hoursAgo(4) },
  ];

  // Add interests to seeded users if missing
  for (const u of users) {
    if (!u.interests) {
      u.interests = u.skills.slice(0, 2);
    }
  }

  // Add human-readable problemCode (PT-000001..PT-000010) and tags to seeded posts
  posts.forEach((p, idx) => {
    p.problemCode = `PT-${String(idx + 1).padStart(6, "0")}`;
    p.tags = p.skills.slice(0, 3).map((s) => s.replace(/^#/, ""));
  });

  await Promise.all([
    writeAtomic("users.json", users),
    writeAtomic("posts.json", posts),
    writeAtomic("comments.json", comments),
    writeAtomic("likes.json", likes),
    writeAtomic("bookmarks.json", bookmarks),
    writeAtomic("follows.json", follows),
  ]);

  console.log(
    `[Seed] Seeded ${users.length} users, ${posts.length} posts, ${comments.length} comments, ${likes.length} likes, ${bookmarks.length} bookmarks, ${follows.length} follows into data/.`
  );
}

seed().catch((err) => {
  console.error("[Seed] Error seeding JSON data:", err);
  process.exit(1);
});
