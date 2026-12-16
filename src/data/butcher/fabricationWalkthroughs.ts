import type { AnatomicalCut, SpeciesId, Vec3Tuple } from "@/lib/butcher/types";

/** Mesh-local plane in model units, used to preview a fabrication cut. */
export interface FabricationCutPlane {
  readonly normal: Vec3Tuple;
  readonly offset: number;
}

export interface CarcassFabricationView {
  readonly cutIds: readonly string[];
  readonly completedCutIds: readonly string[];
  readonly activePlane: FabricationCutPlane | null;
}

export interface FabricationWalkthroughStep {
  readonly cutId: string;
  readonly boardLabel?: string;
  /** Share of the raw starting piece, in hundredths of a percentage point. */
  readonly yieldBasisPoints: number;
  readonly cutPlane: FabricationCutPlane;
  readonly action: string;
  readonly product: string;
  readonly trim: string;
}

export interface FabricationYieldProfile {
  readonly trimBasisPoints: number;
  readonly removedBoneBasisPoints: number;
  readonly lossBasisPoints: number;
  readonly retainedCut?: { readonly label: string; readonly basisPoints: number };
  readonly basis: string;
  readonly referenceName: string;
  readonly referenceUrl: string;
}

export interface FabricationWalkthrough {
  readonly id: string;
  readonly speciesId: SpeciesId;
  readonly name: string;
  readonly startingPiece: string;
  readonly sourceUrl: string;
  readonly yieldProfile: FabricationYieldProfile;
  readonly steps: readonly [FabricationWalkthroughStep, FabricationWalkthroughStep, ...FabricationWalkthroughStep[]];
}

const BEEF_IMPS = "https://www.ams.usda.gov/sites/default/files/media/IMPS_100_Fresh_Beef%5B1%5D.pdf";
const PORK_IMPS = "https://www.ams.usda.gov/sites/default/files/media/IMPS_400_Fresh_Pork%5B1%5D.pdf";

const SHORT_LOIN_PROFILE: FabricationYieldProfile = {
  trimBasisPoints: 0,
  removedBoneBasisPoints: 2386,
  lossBasisPoints: 57,
  basis: "Uses the USDA bone-in short loin cutting test directly: 59.25% boneless strip loin, 16.32% tenderloin, 23.86% bone, and 0.57% cutting loss, without an added secondary steak-trim allowance.",
  referenceName: "USDA boxed beef cutout guide",
  referenceUrl: "https://www.ams.usda.gov/sites/default/files/media/LMRBoxedBeefCutoutsUserGuide.pdf#page=7",
};

const BRISKET_PROFILE: FabricationYieldProfile = {
  trimBasisPoints: 3930,
  removedBoneBasisPoints: 0,
  lossBasisPoints: 70,
  basis: "Uses the conventional boneless brisket cutting test, with flat and point closely trimmed. Trim includes lean trimmings and fat.",
  referenceName: "Texas A&M brisket cutting test, Table 9",
  referenceUrl: "https://oaktrust.library.tamu.edu/server/api/core/bitstreams/24c45ec5-4f4e-4d58-ab00-a6f0293c63e0/content",
};

const SIRLOIN_PROFILE: FabricationYieldProfile = {
  trimBasisPoints: 4890,
  removedBoneBasisPoints: 0,
  lossBasisPoints: 150,
  retainedCut: { label: "Stew meat", basisPoints: 330 },
  basis: "Uses the Choice, cap-on top sirloin butt cutting test with portion-controlled center steaks. Trim includes lean trimmings and fat.",
  referenceName: "Weatherly et al. top sirloin cutting test, Table 12, style 4",
  referenceUrl: "https://pubmed.ncbi.nlm.nih.gov/11811459/",
};

const PORK_LOIN_PROFILE: FabricationYieldProfile = {
  trimBasisPoints: 1129,
  removedBoneBasisPoints: 487,
  lossBasisPoints: 53,
  retainedCut: { label: "Blade and sirloin ends", basisPoints: 1999 },
  basis: "Adapted from the USDA ¼-in trim pork loin model. The whole tenderloin share combines the butt tender and the tenderloin removed from the center section. The chops retain their rib bone.",
  referenceName: "USDA pork cutout guide, Table A-1",
  referenceUrl: "https://www.ams.usda.gov/sites/default/files/media/LMRPorkCutoutHandout.pdf#page=8",
};

export const FABRICATION_WALKTHROUGHS = [
  {
    id: "short-loin",
    speciesId: "beef",
    name: "Beef short loin",
    startingPiece: "Bone-in short loin with the tenderloin attached.",
    sourceUrl: `${BEEF_IMPS}#page=55`,
    yieldProfile: SHORT_LOIN_PROFILE,
    steps: [
      {
        cutId: "tenderloin-filet",
        boardLabel: "Filet Mignon",
        yieldBasisPoints: 1632,
        cutPlane: { normal: [0, 0.48, 1], offset: 0.025 },
        action: "Lift the tenderloin from the inner side of the chine and trim the center section for filets.",
        product: "Boneless filet mignon from the center tenderloin.",
        trim: "Silverskin and side muscle when the filet specification calls for it.",
      },
      {
        cutId: "ny-strip",
        yieldBasisPoints: 5925,
        cutPlane: { normal: [1, 0, 0], offset: 0.04 },
        action: "Bone out the remaining strip loin and portion the loin eye across the grain.",
        product: "Boneless New York strip steak with its outer fat edge trimmed to specification.",
        trim: "Chine and rib bones, plus excess edge fat.",
      },
    ],
  },
  {
    id: "packer-brisket",
    speciesId: "beef",
    name: "Whole packer brisket",
    startingPiece: "Boneless whole brisket with the flat and point still attached.",
    sourceUrl: `${BEEF_IMPS}#page=41`,
    yieldProfile: BRISKET_PROFILE,
    steps: [
      {
        cutId: "brisket-flat",
        yieldBasisPoints: 3800,
        cutPlane: { normal: [0.18, -0.42, 1], offset: 0.028 },
        action: "Separate the deeper, flatter muscle from the point along the fat seam.",
        product: "Boneless brisket flat with a broad, even slicing surface.",
        trim: "Seam fat and any excess surface fat specified for the flat.",
      },
      {
        cutId: "brisket-point",
        yieldBasisPoints: 2200,
        cutPlane: { normal: [1, 0, 0.18], offset: -0.045 },
        action: "Square the thicker point and identify its grain separately before portioning.",
        product: "Boneless brisket point with more internal fat than the flat.",
        trim: "Remaining loose seam fat and irregular edges.",
      },
    ],
  },
  {
    id: "top-sirloin-butt",
    speciesId: "beef",
    name: "Top sirloin butt",
    startingPiece: "Boneless top sirloin butt with the cap still attached.",
    sourceUrl: `${BEEF_IMPS}#page=58`,
    yieldProfile: SIRLOIN_PROFILE,
    steps: [
      {
        cutId: "picanha",
        yieldBasisPoints: 1260,
        cutPlane: { normal: [0.16, 1, 0.7], offset: -0.035 },
        action: "Separate the outer cap at its natural seam and keep the fat cap for a cap-on finish.",
        product: "Picanha, also called coulotte, with its fat cap retained.",
        trim: "Loose seam tissue and excess edge fat.",
      },
      {
        cutId: "top-sirloin",
        boardLabel: "Top Sirloin",
        yieldBasisPoints: 3370,
        cutPlane: { normal: [1, 0.12, 0], offset: 0.04 },
        action: "Trim the cap-off center muscle and portion it into boneless steaks.",
        product: "Center-cut top sirloin steak from the gluteus medius.",
        trim: "Remaining seam tissue, small attached muscles, and excess surface fat.",
      },
    ],
  },
  {
    id: "pork-loin",
    speciesId: "pork",
    name: "Bone-in pork loin",
    startingPiece: "Whole bone-in loin, trimmed to about ¼ in, with the tenderloin attached.",
    sourceUrl: `${PORK_IMPS}#page=32`,
    yieldProfile: PORK_LOIN_PROFILE,
    steps: [
      {
        cutId: "pork-tenderloin",
        yieldBasisPoints: 482,
        cutPlane: { normal: [0, 0.52, 1], offset: 0.024 },
        action: "Lift the tenderloin intact from the inner face of the loin and trim its surface.",
        product: "Whole boneless pork tenderloin, ready to portion.",
        trim: "Silverskin, loose fat, and the side muscle if specified.",
      },
      {
        cutId: "pork-loin-chop",
        boardLabel: "Pork Loin Chop",
        yieldBasisPoints: 5850,
        cutPlane: { normal: [1, 0, 0], offset: 0.035 },
        action: "Portion the center rib section of the remaining loin, keeping a rib attached to each chop.",
        product: "Bone-in center-cut pork loin chop.",
        trim: "Excess edge fat. Blade and sirloin ends remain available for separate products.",
      },
    ],
  },
] as const satisfies readonly FabricationWalkthrough[];

export function defaultFabricationWalkthrough(cut: AnatomicalCut): FabricationWalkthrough {
  const sequences: readonly FabricationWalkthrough[] = FABRICATION_WALKTHROUGHS;
  return sequences.find((sequence) => sequence.steps.some((step) => step.cutId === cut.id)) ??
    sequences.find((sequence) => sequence.speciesId === cut.speciesId) ??
    FABRICATION_WALKTHROUGHS[0];
}
