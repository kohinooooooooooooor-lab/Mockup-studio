import type { DesignZone } from '../types/shirt';
import type { ImageLayer } from '../types/editor';

export const REFERENCE_WIDTH = 800;
export const IMAGE_REFERENCE_WIDTH = 350;
export const MIN_PRINT_SCALE = .05;
export const DEFAULT_MAX_PRINT_SCALE = 20;
export type ModelSize = { x:number; y:number; z:number };
export type SideDimensions = { width:number; height:number };

export function sideDimensions(size:ModelSize,zone:DesignZone):SideDimensions {
  return {width:Math.max(.001,zone==='front'||zone==='back'?size.x:size.z),height:Math.max(.001,size.y)};
}
export function referenceToWorld(reference:number,side:SideDimensions,scale=1) {
  return reference/REFERENCE_WIDTH*side.width*scale;
}
export function imageReferenceSize(aspect:number) {
  const valid=Number.isFinite(aspect)&&aspect>0?aspect:1;
  return {width:IMAGE_REFERENCE_WIDTH,height:IMAGE_REFERENCE_WIDTH/valid};
}
export function imageFitScale(layer:Pick<ImageLayer,'aspectRatio'|'rotation'>,side:SideDimensions,mode:'fit'|'cover') {
  const ref=imageReferenceSize(layer.aspectRatio);
  const w=referenceToWorld(ref.width,side),h=referenceToWorld(ref.height,side);
  const angle=layer.rotation*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  // Cover must enclose every corner of the side even when the artwork is rotated.
  return mode==='fit'?Math.min(side.width/(w*c+h*s),side.height/(w*s+h*c)):
    Math.max((side.width*c+side.height*s)/w,(side.width*s+side.height*c)/h);
}
export function imageMaxScale(layer:Pick<ImageLayer,'aspectRatio'|'rotation'|'scale'>,side?:SideDimensions) {
  return Math.max(DEFAULT_MAX_PRINT_SCALE,Math.ceil(layer.scale),side?Math.ceil(imageFitScale(layer,side,'cover')*1.25):0);
}
export function sidePixelSize(side:SideDimensions,longEdge:number) {
  const factor=longEdge/Math.max(side.width,side.height);
  return {width:Math.max(1,Math.round(side.width*factor)),height:Math.max(1,Math.round(side.height*factor))};
}
