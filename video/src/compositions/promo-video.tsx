import { linearTiming, TransitionSeries } from '@remotion/transitions'
import { fade } from '@remotion/transitions/fade'
import { slide } from '@remotion/transitions/slide'
import { AbsoluteFill, Audio, interpolate, staticFile } from 'remotion'
import { useFontsReady } from '../hooks/use-fonts-ready'
import { SceneAiTailwind } from '../scenes/scene-ai-tailwind'
import { SceneArchitecture } from '../scenes/scene-architecture'
import { SceneBridge } from '../scenes/scene-bridge'
import { SceneEcosystem } from '../scenes/scene-ecosystem'
import { SceneFeatures } from '../scenes/scene-features'
import { SceneGallery } from '../scenes/scene-gallery'
import { SceneHook } from '../scenes/scene-hook'
import { SceneOutro } from '../scenes/scene-outro'
import { SceneQuickstart } from '../scenes/scene-quickstart'
import { COLORS, SCENE_DURATIONS, TOTAL_DURATION_FRAMES, TRANSITION_FRAMES } from '../theme'

const BGM_BASE_VOLUME = 0.72
const FADE_IN_FRAMES = 24
const FADE_OUT_FRAMES = 75

export const DshTaiwindPromo: React.FC = () => {
  useFontsReady()

  const timing = linearTiming({ durationInFrames: TRANSITION_FRAMES })

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgStage }}>
      <Audio
        src={staticFile('audio/bgm.mp3')}
        endAt={TOTAL_DURATION_FRAMES}
        volume={(f) => {
          const fadeIn = interpolate(f, [0, FADE_IN_FRAMES], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
          const fadeOut = interpolate(
            f,
            [TOTAL_DURATION_FRAMES - FADE_OUT_FRAMES, TOTAL_DURATION_FRAMES],
            [1, 0],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            },
          )
          return BGM_BASE_VOLUME * Math.min(fadeIn, fadeOut)
        }}
      />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.hook}>
          <SceneHook />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.architecture}>
          <SceneArchitecture />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.gallery}>
          <SceneGallery />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.bridge}>
          <SceneBridge />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.aiTailwind}>
          <SceneAiTailwind />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.features}>
          <SceneFeatures />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.quickstart}>
          <SceneQuickstart />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.ecosystem}>
          <SceneEcosystem />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.outro}>
          <SceneOutro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  )
}
