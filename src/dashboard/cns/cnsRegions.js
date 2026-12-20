export const BRAIN_IMAGE = {src: 'assets/cns/brain-head.png', w: 1264, h: 848};
export const CONTOURS_SRC = 'assets/cns/etched-squircle-contours.svg';

export const SPINAL_PATH = 'M670 448 C678 510 690 590 696 680 C702 770 704 860 698 940 C692 1010 684 1060 678 1108';

export const CNS_REGIONS = [
  {
    id: 'cortex',
    name: 'Cerebral cortex',
    views: ['brain', 'full'],
    accuracy: 'visible-outline',
    accuracyNote: 'The outer boundary follows the visible cortex. Inner zones on this continuous surface are approximate.',
    role: 'Cognition, attention, and voluntary movement',
    explanation: 'The cerebral cortex is the outer layer of the cerebrum. It supports perception, thought, and the planning of voluntary movement. On this lateral view the lobes form one continuous surface, so the outline is clearer than the internal borders.',
    label: {x: 742, y: 168},
    d: 'M468 176 C462 146 496 120 552 114 C624 106 704 112 766 140 C812 162 830 204 824 246 C818 292 786 322 740 336 C688 352 628 342 578 330 C528 318 492 296 472 258 C454 226 454 200 468 176 Z'
  },
  {
    id: 'prefrontal',
    name: 'Prefrontal cortex',
    views: ['brain', 'full'],
    accuracy: 'approximate-zone',
    accuracyNote: 'Approximate cortical zone on the continuous lateral frontal surface. The artwork does not draw a hard anatomical border.',
    role: 'Planning, decision-making, and executive function',
    explanation: 'The prefrontal cortex sits at the front of the frontal lobe. It is involved in planning, decision-making, and holding a goal in mind. This highlight marks that anterior zone on the visible left hemisphere.',
    label: {x: 528, y: 188},
    d: 'M478 176 C476 150 502 132 536 132 C566 132 582 150 584 178 C586 210 576 240 560 260 C544 276 518 278 500 262 C482 246 474 218 474 196 C474 186 476 180 478 176 Z'
  },
  {
    id: 'motor',
    name: 'Motor cortex',
    views: ['brain', 'full'],
    accuracy: 'approximate-zone',
    accuracyNote: 'Approximate cortical zone along the superior mid-cortex. The central sulcus is suggested by the gyri, not labeled as a measured boundary.',
    role: 'Voluntary movement and motor control',
    explanation: 'The motor cortex lies toward the back of the frontal lobe and helps initiate voluntary movement. On this side view it is shown as a superior band just in front of the somatosensory zone.',
    label: {x: 648, y: 168},
    d: 'M610 132 C628 118 662 116 684 130 C694 150 696 186 688 220 C680 248 662 262 640 260 C618 256 606 232 604 198 C602 168 602 146 610 132 Z'
  },
  {
    id: 'somatosensory',
    name: 'Somatosensory cortex',
    views: ['brain', 'full'],
    accuracy: 'approximate-zone',
    accuracyNote: 'Approximate cortical zone immediately behind the motor band on the continuous parietal surface.',
    role: 'Sensory processing',
    explanation: 'The somatosensory cortex processes touch, body position, and related sensory signals. It sits just behind the motor cortex on the lateral hemisphere shown here.',
    label: {x: 724, y: 176},
    d: 'M690 132 C714 126 744 136 758 160 C766 186 764 220 752 246 C738 266 712 268 694 252 C680 236 676 204 678 172 C680 150 682 138 690 132 Z'
  },
  {
    id: 'cerebellum',
    name: 'Cerebellum',
    views: ['brain', 'full'],
    accuracy: 'visible-structure',
    accuracyNote: 'Follows the finely striated cerebellum visible below and behind the temporal lobe.',
    role: 'Coordination, balance, and motor learning',
    explanation: 'The cerebellum sits under the back of the cerebrum. It helps coordinate movement, balance, and the learning of motor skills. Its striped folia are visible on this illustration.',
    label: {x: 700, y: 368},
    d: 'M628 350 C640 332 676 326 716 334 C748 342 762 366 752 392 C740 414 700 424 664 418 C636 412 620 390 622 368 C623 358 624 354 628 350 Z'
  },
  {
    id: 'brainstem',
    name: 'Brainstem',
    views: ['brain', 'full'],
    accuracy: 'visible-structure',
    accuracyNote: 'Follows the short upper brainstem descending from beneath the cerebellum into the upper neck.',
    role: 'Autonomic functions and arousal',
    explanation: 'The brainstem connects the brain with the spinal cord. It supports basic autonomic functions such as breathing and arousal. Only the upper portion is visible on this head illustration.',
    label: {x: 678, y: 448},
    d: 'M650 402 C658 392 682 392 692 404 C700 424 700 452 694 476 C688 494 670 498 656 488 C646 476 644 448 646 424 C647 412 648 406 650 402 Z'
  },
  {
    id: 'spinal',
    name: 'Spinal cord',
    views: ['full'],
    accuracy: 'complementary-pathway',
    accuracyNote: 'Shown only in the Full CNS view on a drawn pathway. The head illustration does not include a spinal cord, and the neck is not used as a stand-in hotspot.',
    role: 'Communication between brain and body',
    explanation: 'The spinal cord carries signals between the brain and the rest of the body. It is not present on the brain illustration, so it is drawn as a complementary pathway in the Full CNS view.',
    label: {x: 724, y: 760},
    path: SPINAL_PATH,
    hitWidth: 34
  }
];

export function regionsForView(mode) {
  return CNS_REGIONS.filter(region => region.views.includes(mode));
}

export function regionById(id) {
  return CNS_REGIONS.find(region => region.id === id) || null;
}
