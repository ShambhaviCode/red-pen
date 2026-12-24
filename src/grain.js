// Real paper under the printed bill: fibres, a few creases. One still frame, so it costs nothing after that.
// Built into public/js/grain.js with: npm run grain
import { ShaderMount, paperTextureFragmentShader, getShaderNoiseTexture, getShaderColorFromString } from '@paper-design/shaders';

export async function grain(el) {
  const noise = getShaderNoiseTexture();
  await noise.decode();
  return new ShaderMount(el, paperTextureFragmentShader, {
    u_image: undefined, u_isImage: false, u_noiseTexture: noise, u_imageAspectRatio: 1,
    u_colorBack: getShaderColorFromString('#ffffff'), u_colorPaper: getShaderColorFromString('#ffffff'), u_colorShadow: getShaderColorFromString('#a9b6cc'),
    u_blending: 0, u_distortion: 0, u_clip: false, u_angle: 40, u_seed: 5.8,
    u_roughness: 0.12, u_roughnessSize: 0.4, u_roughnessRows: 0, u_fiber: 0.16, u_fiberSize: 0.3,
    u_folds: 0.42, u_foldSizeX: 0.9, u_foldSizeY: 0.45, u_foldOffsetX: 0.1, u_foldOffsetY: 0.3,
    u_wrinkles: 0, u_wrinkleSize: 0.5, u_crumples: 0.24, u_crumpleCount: 8, u_drops: 0,
    u_fit: 2, u_scale: 1, u_rotation: 0, u_originX: 0.5, u_originY: 0.5, u_offsetX: 0, u_offsetY: 0, u_worldWidth: 0, u_worldHeight: 0,
  }, { alpha: true }, 0, 0, 1, 1600 * 900);
}
