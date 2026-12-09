/* Myo 3D body: how the meshes in models/body.glb map to the readiness regions in MUS (src/app.js).
   Plain script, no build step: defines window.MyoBodyMap.
   Mesh names come from scripts/build-body-asset.py. */
(function () {
  'use strict';

  // The 18 readiness regions. Each has one mesh, muscle_<id>, holding the real muscles of that region, left and right.
  var REGIONS = ['shoulders', 'chest', 'biceps', 'forearms', 'abdominals', 'obliques', 'hipflexors', 'abductors', 'quads',
    'adductors', 'traps', 'upperback', 'lats', 'triceps', 'lowerback', 'glutes', 'hamstrings', 'calves'];

  // Peripheral nerve -> the regions whose muscles it supplies. Selecting a region lights these nerves.
  var NERVE_REGIONS = {
    axillary: ['shoulders'],                       // deltoid, teres minor
    suprascapular: ['shoulders', 'upperback'],     // supraspinatus, infraspinatus
    musculocutaneous: ['biceps'],                  // biceps, brachialis, coracobrachialis
    radial: ['triceps', 'forearms'],               // triceps, anconeus, wrist and finger extensors
    median: ['forearms'],                          // wrist and finger flexors, pronators
    ulnar: ['forearms'],                           // flexor carpi ulnaris, medial half of flexor digitorum profundus
    medial_pectoral: ['chest'],
    lateral_pectoral: ['chest'],
    long_thoracic: ['chest'],                      // serratus anterior (in the chest region)
    thoracodorsal: ['lats'],
    dorsal_scapular: ['upperback', 'traps'],       // rhomboids, levator scapulae
    accessory: ['traps'],                          // cranial nerve XI
    intercostal: ['abdominals', 'obliques'],       // lower intercostal (thoraco-abdominal) nerves
    femoral: ['quads', 'hipflexors'],              // quadriceps, sartorius, iliacus
    obturator: ['adductors'],
    superior_gluteal: ['abductors'],               // gluteus medius and minimus, tensor fasciae latae
    sciatic: ['hamstrings', 'adductors'],          // hamstrings, and the hamstring part of adductor magnus
    tibial: ['calves'],
    common_fibular: ['hamstrings'],                // short head of biceps femoris
    deep_fibular: [],                              // shin muscles, which are not a readiness region
    superficial_fibular: []                        // fibularis longus and brevis, not a readiness region
  };

  // Spinal cord segment -> regions whose nerve roots leave there. Used for regions the atlas has no named nerve for
  // (glutes: inferior gluteal nerve; lower back: dorsal rami) and for the CNS tile's cord highlight.
  var CORD_REGIONS = {
    cervical: ['shoulders', 'chest', 'biceps', 'triceps', 'forearms', 'traps', 'upperback', 'lats'],  // C1-T1, brachial plexus
    thoracic: ['abdominals', 'obliques', 'lowerback'],                                                // T2-T12
    lumbar: ['hipflexors', 'quads', 'adductors', 'abductors', 'lowerback'],                          // L1-L5
    sacral: ['glutes', 'hamstrings', 'calves']                                                        // S1-S5
  };

  function nervesForRegion(id) {
    return Object.keys(NERVE_REGIONS).filter(function (n) { return NERVE_REGIONS[n].indexOf(id) >= 0; });
  }

  function cordSegmentsForRegion(id) {
    return Object.keys(CORD_REGIONS).filter(function (s) { return CORD_REGIONS[s].indexOf(id) >= 0; });
  }

  window.MyoBodyMap = {
    REGIONS: REGIONS,
    NERVE_REGIONS: NERVE_REGIONS,
    CORD_REGIONS: CORD_REGIONS,
    nervesForRegion: nervesForRegion,
    cordSegmentsForRegion: cordSegmentsForRegion
  };
})();
