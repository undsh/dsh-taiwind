import { Composition, Still } from 'remotion'
import { DshTaiwindPromo } from './compositions/promo-video'
import { BilibiliCover } from './cover/bilibili-cover'
import { TOTAL_DURATION_FRAMES, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH } from './theme'

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="DshTaiwindPromo"
      component={DshTaiwindPromo}
      durationInFrames={TOTAL_DURATION_FRAMES}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
    <Still
      id="BilibiliCover"
      component={BilibiliCover}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  </>
)
