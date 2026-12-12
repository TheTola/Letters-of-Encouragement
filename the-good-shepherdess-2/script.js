const TRANSITION_SOUNDS = {"classic": ["gallery/sounds/transitions/classic/flip1.mp3", "gallery/sounds/transitions/classic/flip2.mp3", "gallery/sounds/transitions/classic/flip3.mp3", "gallery/sounds/transitions/classic/flip4.mp3", "gallery/sounds/transitions/classic/flip5.mp3", "gallery/sounds/transitions/classic/flip6.mp3", "gallery/sounds/transitions/classic/flip7.mp3", "gallery/sounds/transitions/classic/flip8.mp3", "gallery/sounds/transitions/classic/flip9.mp3", "gallery/sounds/transitions/classic/flip10.mp3"], "shuffle_deal": ["gallery/sounds/transitions/shuffle_deal/deal.mp3", "gallery/sounds/transitions/shuffle_deal/return.mp3"], "pixelate": ["gallery/sounds/transitions/pixelate/dissolve-reveal.mp3"], "envelope": ["gallery/sounds/transitions/envelope/open-letter.mp3", "gallery/sounds/transitions/envelope/return-letter.mp3"], "curtain": ["gallery/sounds/transitions/curtain/close-open.mp3"]};

function createPageEffect(name, context, curtains){
  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (start, end, amount) => start + (end - start) * amount;
  const ease = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };

  function artwork(art, ratio, {x = 0, y = 0, angle = 0, scale = 1, opacity = 1} = {}){
    if (opacity <= 0) return;
    context.save();
    context.globalAlpha = opacity;
    context.translate(art.x + art.w / 2 + x, art.y + art.h / 2 + y);
    context.rotate(angle);
    context.scale(scale, scale);
    context.shadowColor = 'rgba(0,0,0,.48)';
    context.shadowBlur = 23 * ratio;
    context.shadowOffsetY = 10 * ratio;
    context.drawImage(art.texture, -art.w / 2, -art.h / 2, art.w, art.h);
    context.restore();
  }

  function shape(points, fill){
    context.beginPath();
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
  }

  function paper(top, height, light, dark){
    const gradient = context.createLinearGradient(0, top, 0, top + height);
    gradient.addColorStop(0, light);
    gradient.addColorStop(1, dark);
    return gradient;
  }

  function shuffle({progress, width, height, leaf, page, pixelRatio}){
    const riffle = Math.sin(Math.PI * clamp(progress / .54));
    const flick = ease((progress - .19) / .43);
    const deal = ease((progress - .39) / .57);
    const settling = Math.sin(Math.PI * deal);
    for (let card = 3; card >= 1; card -= 1){
      const side = card % 2 ? 1 : -1;
      const x = side * riffle * (leaf.w * .08 + card * 5);
      context.save();
      context.globalAlpha = clamp(riffle * 2.4);
      context.translate(leaf.x + leaf.w / 2 + x, leaf.y + leaf.h / 2 + card * (1 + riffle * 3));
      context.rotate(side * riffle * (.027 + card * .034));
      context.beginPath();
      context.roundRect(-leaf.w * .48, -leaf.h * .48, leaf.w * .96, leaf.h * .96, leaf.radius);
      context.fillStyle = card % 2 ? '#544766' : '#253b52';
      context.fill();
      context.lineWidth = 1.4;
      context.strokeStyle = '#cdbfac';
      context.stroke();
      context.restore();
    }
    artwork(leaf, pixelRatio, {
      x:riffle * leaf.w * .09 - flick * (width + leaf.w) * .70,
      y:-Math.sin(Math.PI * flick) * height * .12,
      angle:riffle * .048 - flick * .53,
      opacity:1 - ease((flick - .70) / .27),
    });
    artwork(page, pixelRatio, {
      x:(1 - deal) * (width + page.w) * .64 - settling * page.w * .075,
      y:(1 - deal) * height * .23 - settling * page.h * .16,
      angle:(1 - deal) * .44 - settling * .07,
      scale:mix(.80, 1, deal),
      opacity:ease((progress - .39) / .13),
    });
  }

  function pixelation(){
    const cells = document.createElement('canvas');
    const pixels = cells.getContext('2d');
    if (!pixels) return null;
    return ({progress, width, height, leaf, page}) => {
      const artwork = progress < .5 ? leaf : page;
      const dissolve = ease(Math.min(progress, 1 - progress) / .43);
      context.save();
      context.globalAlpha = dissolve;
      context.fillStyle = '#000';
      context.fillRect(0, 0, width, height);
      if (dissolve < 1){
        const size = mix(1, Math.min(124, Math.max(artwork.w, artwork.h) * .34), dissolve * dissolve);
        const columns = Math.max(1, Math.ceil(artwork.w / size));
        const rows = Math.max(1, Math.ceil(artwork.h / size));
        if (cells.width !== columns || cells.height !== rows){
          cells.width = columns;
          cells.height = rows;
        } else pixels.clearRect(0, 0, columns, rows);
        pixels.drawImage(artwork.texture, 0, 0, columns, rows);
        const dropout = ease((dissolve - .56) / .44);
        if (dropout > 0){
          pixels.fillStyle = '#000';
          for (let y = 0; y < rows; y += 1){
            for (let x = 0; x < columns; x += 1){
              const seed = Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663);
              const sample = (Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0) / 4294967296;
              if (sample < dropout) pixels.fillRect(x, y, 1, 1);
            }
          }
        }
        context.imageSmoothingEnabled = false;
        context.globalAlpha = 1 - ease((dissolve - .68) / .32);
        context.drawImage(cells, artwork.x, artwork.y, artwork.w, artwork.h);
      }
      context.restore();
    };
  }

  function envelope({progress, width, height, leaf, page, pixelRatio}){
    const leave = ease(progress / .24);
    artwork(leaf, pixelRatio, {y:height * .065 * leave, scale:1 - .09 * leave, opacity:1 - leave});

    const arrive = ease((progress - .06) / .25);
    const open = ease((progress - .26) / .23);
    const pull = ease((progress - .44) / .50);
    const fall = ease((progress - .74) / .25);
    const w = Math.min(width - 16, Math.max(page.w * 1.19, Math.min(width * .69, 410)));
    const h = Math.min(w * .55, height * .30);
    const center = page.x + page.w / 2;
    const x = Math.min(width - w - 8, Math.max(8, center - w / 2));
    const y = Math.min(height - h - 10, page.y + page.h * .54) + h * (.53 * (1 - arrive) + 1.12 * fall);
    const middle = x + w / 2;
    const opacity = arrive * (1 - fall);
    const flapEdge = y + h * .64 * Math.cos(Math.PI * open);
    const flap = [[x, y], [x + w, y], [middle, flapEdge]];

    if (opacity > 0){
      context.save();
      context.globalAlpha = opacity;
      context.shadowColor = 'rgba(0,0,0,.47)';
      context.shadowBlur = 24 * pixelRatio;
      context.shadowOffsetY = 9 * pixelRatio;
      context.beginPath();
      context.roundRect(x, y, w, h, Math.min(7, h * .06));
      context.fillStyle = paper(y, h, '#d8bb95', '#aa7852');
      context.fill();
      context.shadowColor = 'transparent';
      if (open >= .5) shape(flap, paper(flapEdge, Math.max(1, y - flapEdge), '#e6c9a4', '#ae7e5d'));
      context.restore();
    }

    if (pull > 0){
      const startScale = Math.min(.72, w * .82 / page.w, h * .84 / page.h);
      const startY = y + page.h * startScale / 2 + h * .025;
      const targetY = page.y + page.h / 2;
      context.save();
      context.beginPath();
      context.rect(0, 0, width, opacity > 0 ? Math.min(height, y) : height);
      context.clip();
      artwork(page, pixelRatio, {
        x:(middle - center) * (1 - pull),
        y:mix(startY, targetY, pull) - targetY - Math.sin(Math.PI * pull) * h * .62,
        scale:mix(startScale, 1, ease((progress - .51) / .44)),
      });
      context.restore();
    }

    if (opacity > 0){
      context.save();
      context.globalAlpha = opacity;
      shape([[x, y], [middle, y + h * .69], [x, y + h]], paper(y, h, '#ebd0ab', '#c49b72'));
      shape([[x + w, y], [middle, y + h * .69], [x + w, y + h]], paper(y, h, '#e2c39c', '#bd8e65'));
      shape([[x, y + h], [middle, y + h * .43], [x + w, y + h]], paper(y, h, '#e5c399', '#c49368'));
      if (open < .5) shape(flap, paper(y, h * .66, '#f0d6b2', '#c59c75'));
      context.restore();
    }
  }

  function curtain({progress, width, height, leaf, page, pixelRatio}){
    const amount = ease(Math.min(progress, 1 - progress) / .43);
    artwork(progress < .5 ? leaf : page, pixelRatio);
    const half = width / 2;
    for (let side = 0; side < 2; side += 1){
      const image = curtains[side];
      context.save();
      context.translate((side ? 1 : -1) * half * (1 - amount), 0);
      context.beginPath();
      context.rect(side ? half - .5 : 0, 0, half + .5, height);
      context.clip();
      const folds = context.createLinearGradient(side ? half : 0, 0, side ? width : half, 0);
      folds.addColorStop(0, '#171019');
      folds.addColorStop(.33, '#3b2335');
      folds.addColorStop(.64, '#261723');
      folds.addColorStop(1, '#140d17');
      context.fillStyle = folds;
      context.fillRect(0, 0, width, height);
      if (image?.naturalWidth){
        const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
        const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      }
      context.restore();
    }
  }

  switch (name){
    case 'shuffle_deal': return shuffle;
    case 'pixelate': return pixelation();
    case 'envelope': return envelope;
    case 'curtain': return curtain;
    default: return null;
  }
}

function createPageTurn(canvas, stage, leafImage, pageImage, isCover, transition = 'classic', curtains = [], firstPage = isCover){
  if (!leafImage?.naturalWidth || !pageImage?.naturalWidth) return null;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const effect = transition === 'classic' ? null : createPageEffect(transition, context, curtains);
  if (transition !== 'classic' && !effect) return null;

  const columns = 20;
  const rows = 4;
  const thickness = isCover ? .012 : .006;
  const colorProperty = firstPage ? '--cover-turn-rgb' : '--page-turn-rgb';
  const color = getComputedStyle(stage).getPropertyValue(colorProperty).trim()
    || (firstPage ? '46,46,46' : '237,230,217');
  const channels = color.split(',').map(Number);
  const shade = factor => `rgb(${channels.map(channel => Math.min(255, Math.round(channel * factor))).join(',')})`;
  const binding = shade(.78);
  const limit = (value, min, max) => Math.min(Math.max(value, min), max);
  const mix = (from, to, amount) => from + (to - from) * amount;
  const ease = value => {
    const t = limit(value, 0, 1);
    return t * t * (3 - 2 * t);
  };
  let width = 0, height = 0, pixelRatio = 1;
  let leaf, page, lining;

  function capture(image, viewport){
    const rect = image.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2 || !image.naturalWidth) return null;
    const style = getComputedStyle(image);
    const [x, y] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
    const fit = style.objectFit === 'cover' ? Math.max : Math.min;
    const imageScale = fit(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    const imageWidth = image.naturalWidth * imageScale;
    const imageHeight = image.naturalHeight * imageScale;
    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    const resolution = Math.min(pixelRatio, 1600 / Math.max(rect.width, rect.height));
    const texture = document.createElement('canvas');
    texture.width = Math.max(1, Math.round(rect.width * resolution));
    texture.height = Math.max(1, Math.round(rect.height * resolution));
    const paint = texture.getContext('2d');
    if (!paint) return null;
    paint.scale(texture.width / rect.width, texture.height / rect.height);
    paint.beginPath();
    paint.roundRect(0, 0, rect.width, rect.height, radius);
    paint.clip();
    paint.drawImage(image, (rect.width - imageWidth) * (Number.isFinite(x) ? x : .5),
      (rect.height - imageHeight) * (Number.isFinite(y) ? y : .5), imageWidth, imageHeight);
    return { texture, radius, x:rect.left - viewport.left, y:rect.top - viewport.top, w:rect.width, h:rect.height };
  }

  function captureLining(){
    const texture = document.createElement('canvas');
    texture.width = 240;
    texture.height = 360;
    const paint = texture.getContext('2d');
    if (!paint) return null;
    const wash = paint.createRadialGradient(110, 105, 12, 120, 145, 265);
    wash.addColorStop(0, shade(1));
    wash.addColorStop(1, shade(firstPage ? .58 : .88));
    paint.beginPath();
    paint.roundRect(0, 0, 240, 360, Math.min(14, 240 * leaf.radius / leaf.w));
    paint.clip();
    paint.fillStyle = wash;
    paint.fillRect(0, 0, 240, 360);
    if (isCover){
      paint.strokeStyle = 'rgba(192,155,108,.35)';
      paint.strokeRect(11, 11, 218, 338);
    }
    return texture;
  }

  function measure(){
    const viewport = stage.getBoundingClientRect();
    width = viewport.width;
    height = viewport.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    leaf = capture(leafImage, viewport);
    page = capture(pageImage, viewport);
    if (!leaf || !page) return false;
    if (!effect){
      lining = captureLining();
      if (!lining) return false;
    }
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    return true;
  }

  function layout(progress){
    // Keep each page's aspect ratio, reframing only to make room for the spread.
    const spread = ease(Math.min(progress / .23, (1 - progress) / .23));
    const align = ease(progress / .29);
    const tuck = ease((progress - .49) / .23);
    const closedScale = Math.min(1, leaf.w / page.w, leaf.h / page.h);
    const tuckedScale = Math.min(1, page.w / leaf.w, page.h / leaf.h);
    const leafScale = mix(1, tuckedScale, tuck);
    const pageScale = mix(closedScale, 1, align);
    const leafWidth = leaf.w * leafScale, leafHeight = leaf.h * leafScale;
    const pageWidth = page.w * pageScale, pageHeight = page.h * pageScale;
    const tallest = Math.max(leafHeight, pageHeight);
    const margin = 8;
    const fit = Math.min(1, (width - 2 * margin) / (1.12 * (leafWidth + pageWidth)),
      (height - 2 * margin) / (1.29 * tallest));
    const zoom = mix(1, fit, spread);
    const spine = mix(leaf.x, page.x, align);
    const center = mix(leaf.y + leaf.h / 2, page.y + page.h / 2, align);
    const x = mix(spine, limit(spine, margin + leafWidth * fit * 1.12,
      width - margin - pageWidth * fit * 1.12), spread);
    const y = mix(center, limit(center, margin + tallest * fit * .645,
      height - margin - tallest * fit * .645), spread);
    return {
      leafBox:{x, y:y - leafHeight * zoom / 2, w:leafWidth * zoom, h:leafHeight * zoom},
      pageBox:{x, y:y - pageHeight * zoom / 2, w:pageWidth * zoom, h:pageHeight * zoom},
      zoom:zoom * pageScale,
    };
  }

  function project(box, x, y, z, u, v){
    const perspective = 1 / (1 - z / 4.9);
    return {x:box.x + (.5 + (x - .5) * perspective) * box.w,
      y:box.y + (.5 + (y - .5) * perspective) * box.h, z, u, v};
  }

  function polygon(points, overlap = 0){
    const cx = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const cy = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    context.beginPath();
    points.forEach((point, index) => {
      const x = point.x + overlap * Math.sign(point.x - cx);
      const y = point.y + overlap * Math.sign(point.y - cy);
      if (index) context.lineTo(x, y);
      else context.moveTo(x, y);
    });
    context.closePath();
  }

  function winding(a, b, c){
    return (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
  }

  function paintFace(face){
    const [a, b, c] = face.points;
    if (!face.texture){
      polygon(face.points);
      context.fillStyle = binding;
      context.fill();
      return;
    }
    const u = face.reverse ? 1 - a.u : a.u;
    const du = (b.u - a.u) * (face.reverse ? -1 : 1);
    const eu = (c.u - a.u) * (face.reverse ? -1 : 1);
    const dv = b.v - a.v, ev = c.v - a.v;
    const determinant = du * ev - eu * dv;
    const xx = ((b.x - a.x) * ev - (c.x - a.x) * dv) / determinant;
    const xy = ((b.y - a.y) * ev - (c.y - a.y) * dv) / determinant;
    const yx = ((c.x - a.x) * du - (b.x - a.x) * eu) / determinant;
    const yy = ((c.y - a.y) * du - (b.y - a.y) * eu) / determinant;
    context.save();
    // Overlap internal triangle edges by a fraction of a pixel to prevent seams.
    polygon(face.points, .45);
    context.clip();
    context.transform(xx, xy, yx, yy, a.x - u * xx - a.v * yx, a.y - u * xy - a.v * yy);
    context.filter = face.light;
    context.drawImage(face.texture, 0, 0, 1, 1);
    context.restore();
  }

  function mesh(box, radians){
    const swing = Math.sin(radians);
    const hingeX = -.055 * Math.sin(radians / 2);
    const hingeZ = .011 - .065 * (1 - Math.cos(radians / 2));
    const grid = Array.from({length:rows + 1}, (_, r) => {
      const v = r / rows;
      const rootAngle = radians + .18 * swing * (.55 - v);
      const bend = (swing < 0 ? .38 : .69) * Math.abs(swing) * (1.1 - .45 * v);
      return Array.from({length:columns + 1}, (_, i) => {
        const u = i / columns;
        const tangent = rootAngle - bend * u;
        const x = hingeX + (bend > .00001 ? (Math.sin(rootAngle) - Math.sin(tangent)) / bend : u * Math.cos(rootAngle));
        const z = hingeZ + (bend > .00001 ? (Math.cos(tangent) - Math.cos(rootAngle)) / bend : u * Math.sin(rootAngle));
        const y = v - .016 * swing * u * u * (1 - v);
        const nx = -Math.sin(tangent), nz = Math.cos(tangent);
        const dx = nx * thickness / 2, dz = nz * thickness / 2;
        return {x, y, z, light:-.52 * nx + .85 * nz,
          front:project(box, x + dx, y, z + dz, u, v), back:project(box, x - dx, y, z - dz, u, v)};
      });
    });
    const faces = [];
    function add(points, texture, brightness, reverse = false){
      for (const [a, b, c] of [[points[0], points[1], points[2]], [points[0], points[2], points[3]]]){
        const area = winding(a, b, c);
        if (Math.abs(area) < .12 || (texture && (reverse ? area >= 0 : area <= 0))) continue;
        faces.push({points:[a,b,c], texture, reverse, depth:(a.z + b.z + c.z) / 3,
          light:brightness < .995 ? `brightness(${brightness.toFixed(2)})` : 'none'});
      }
    }
    function rim(a, b){ add([a.front, b.front, b.back, a.back], null, 1); }
    for (let r = 0; r < rows; r += 1){
      for (let c = 0; c < columns; c += 1){
        const quad = [grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]];
        const light = quad.reduce((sum, point) => sum + point.light, 0) / 4;
        add(quad.map(point => point.front), leaf.texture, Math.min(1, .75 + .30 * light));
        add(quad.map(point => point.back), lining, Math.min(1, .8 - .22 * light), true);
      }
      rim(grid[r][0], grid[r + 1][0]);
      rim(grid[r][columns], grid[r + 1][columns]);
    }
    for (let c = 0; c < columns; c += 1){
      rim(grid[0][c], grid[0][c + 1]);
      rim(grid[rows][c], grid[rows][c + 1]);
    }
    faces.sort((a, b) => a.depth - b.depth);
    return {grid, faces};
  }

  function paintStack(box, radius, progress, texture, grid){
    const depth = Math.sin(Math.PI * progress);
    const edge = Math.min(10, box.w * .038) * depth;
    context.save();
    context.shadowColor = 'rgba(0,0,0,.45)';
    context.shadowBlur = 25 * pixelRatio;
    context.shadowOffsetY = 10 * pixelRatio;
    if (grid){
      context.globalAlpha = Math.min(1, depth * 4);
      context.fillStyle = binding;
      context.beginPath();
      context.roundRect(box.x - edge, box.y + edge / 3, box.w + edge * 1.45, box.h + edge / 2, radius);
      context.fill();
      const first = grid[0][0].front, last = grid[rows][0].front;
      const left = Math.min(box.x - edge, first.x - 1);
      const right = box.x + Math.max(2, box.w * .025);
      const top = Math.max(box.y, first.y);
      const bottom = Math.min(box.y + box.h, last.y);
      const spine = context.createLinearGradient(left, 0, right, 0);
      spine.addColorStop(0, binding);
      spine.addColorStop(.36, shade(firstPage ? 1.18 : .93));
      spine.addColorStop(1, binding);
      context.shadowColor = 'transparent';
      context.fillStyle = spine;
      context.fillRect(left, top, right - left, bottom - top);
    }
    context.globalAlpha = 1;
    context.shadowColor = 'rgba(0,0,0,.45)';
    context.drawImage(texture, box.x, box.y, box.w, box.h);
    context.restore();
  }

  function paintShadow(grid, leafBox, pageBox, radius, radians){
    if (radians <= 0 || radians >= Math.PI) return;
    const edge = [...grid[0], ...grid[rows].slice().reverse()];
    const cast = edge.map(point => {
      const lift = Math.max(0, point.z);
      return project(leafBox, point.x + .27 * lift, point.y + .08 * lift, 0);
    });
    context.save();
    context.beginPath();
    context.roundRect(pageBox.x, pageBox.y, pageBox.w, pageBox.h, radius);
    context.clip();
    context.globalAlpha = .23 * Math.sin(radians);
    context.filter = `blur(${Math.max(2, leafBox.w * .045) * pixelRatio}px)`;
    polygon(cast);
    context.fillStyle = '#171717';
    context.fill();
    context.restore();
  }

  if (!measure()) return null;
  return progress => {
    if (context.isContextLost?.()) return false;
    const viewport = stage.getBoundingClientRect();
    if ((viewport.width !== width || viewport.height !== height) && !measure()) return false;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (progress === 0 || progress === 1){
      const artwork = progress === 0 ? leaf : page;
      paintStack(artwork, artwork.radius, 0, artwork.texture);
      return true;
    }
    if (effect){
      effect({progress, width, height, leaf, page, pixelRatio});
      return true;
    }
    const {leafBox, pageBox, zoom} = layout(progress);
    const radius = page.radius * zoom;
    const radians = progress * 2 * Math.PI;
    const {grid, faces} = mesh(leafBox, radians);
    const foreground = faces.findIndex(face => face.depth >= 0);
    const behindCount = foreground < 0 ? faces.length : foreground;
    if (behindCount){
      // The stack occludes the cover even when the artwork itself has alpha.
      context.save();
      context.beginPath();
      context.rect(0, 0, width, height);
      context.roundRect(pageBox.x, pageBox.y, pageBox.w, pageBox.h, radius);
      context.clip('evenodd');
      for (let i = 0; i < behindCount; i += 1) paintFace(faces[i]);
      context.restore();
    }
    paintStack(pageBox, radius, progress, page.texture, grid);
    paintShadow(grid, leafBox, pageBox, radius, radians);
    for (let i = behindCount; i < faces.length; i += 1) paintFace(faces[i]);
    return true;
  };
}

function installViewerSideControls(slideshow, {volumeControl, slider, muteButton, soundButton, openText,
    desktopViewer, currentArtwork, closeSound}){
  slideshow.append(volumeControl);
  if (!desktopViewer){
    openText.textContent = 'Show Message';
    openText.classList.remove('hud-button-icon');
  }
  soundButton.title = 'Sound';
  soundButton.setAttribute('aria-controls', 'desktop-sound-settings');
  const soundSettings = document.createElement('div');
  soundSettings.id = 'desktop-sound-settings';
  soundSettings.hidden = true;
  const volumeLabel = document.createElement('label');
  volumeLabel.append('Volume', slider);
  soundSettings.append(volumeLabel, muteButton);
  volumeControl.append(soundSettings);

  function updateArtwork(){
    const artwork = currentArtwork();
    const available = !!artwork?.naturalWidth && !artwork.parentElement.classList.contains('asset-failed');
    if (available){
      const left = artwork.offsetLeft;
      slideshow.style.setProperty('--viewer-page-left', `${left}px`);
      slideshow.style.setProperty('--viewer-page-right', `${slideshow.clientWidth - left - artwork.offsetWidth}px`);
      slideshow.style.setProperty('--viewer-page-top', `${artwork.offsetTop}px`);
    } else {
      slideshow.style.removeProperty('--viewer-page-left');
      slideshow.style.removeProperty('--viewer-page-right');
      slideshow.style.removeProperty('--viewer-page-top');
    }
  }

  document.addEventListener('pointerdown', event => {
    if (!soundSettings.hidden && !volumeControl.contains(event.target)) closeSound();
  }, {passive:true});
  volumeControl.addEventListener('focusout', event => {
    if (!soundSettings.hidden && event.relatedTarget && !volumeControl.contains(event.relatedTarget)) closeSound();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || soundSettings.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    closeSound();
    soundButton.focus({preventScroll:true});
  }, true);

  return {updateArtwork, setSoundOpen(open){ soundSettings.hidden = !open; }};
}

function installDesktopViewer(root, {slideshow, restartButton, fullscreenButton}){
  root.classList.add('desktop-viewer');
  const actions = root.querySelector('#viewer-actions-left');
  actions.parentElement.inert = true;
  const restartArtwork = restartButton.querySelector('template').content.firstElementChild;
  const [fullscreenArtwork, exitFullscreenArtwork] = fullscreenButton.querySelector('template').content.children;
  restartButton.replaceChildren(restartArtwork);
  fullscreenButton.replaceChildren(fullscreenArtwork);
  actions.append(fullscreenButton);
  root.querySelector('#page-navigation')?.remove();

  let controlsTimer = null;
  let reading = null;
  const focusControls = '#viewer-actions, #open-text, #prev, #next, #volume-control, .hud-button-close';
  function revealControls(){
    clearTimeout(controlsTimer);
    root.classList.remove('desktop-controls-hidden');
    if (document.fullscreenElement !== root) return;
    controlsTimer = setTimeout(() => {
      const focus = document.activeElement;
      if (focus?.matches(':focus-visible') && focus.closest(focusControls)) return;
      root.classList.add('desktop-controls-hidden');
    }, 3000);
  }
  root.addEventListener('pointermove', revealControls, {passive:true});
  root.addEventListener('focusin', revealControls);
  root.addEventListener('focusout', revealControls);
  document.addEventListener('fullscreenchange', revealControls);
  document.addEventListener('keydown', revealControls, true);

  function rememberPosition(){
    const {wall, content, width, height, restoredTop} = reading;
    const top = wall.scrollTop;
    if (width !== slideshow.clientWidth || height !== slideshow.clientHeight || top === restoredTop) return;
    reading.position = {progress:top / Math.max(1, wall.scrollHeight - wall.clientHeight)};
    if (!top) return;

    const frame = wall.getBoundingClientRect();
    const text = content.getBoundingClientRect();
    const x = (Math.max(frame.left, text.left) + Math.min(frame.right, text.right)) / 2;
    for (const offset of [4, 24]){
      const y = Math.min(frame.top + offset, frame.bottom - 1);
      const caret = document.caretPositionFromPoint?.(x, y);
      const fallback = caret ? null : document.caretRangeFromPoint?.(x, y);
      const node = caret?.offsetNode ?? fallback?.startContainer;
      if (node?.nodeType !== Node.TEXT_NODE || !node.length || !content.contains(node)) continue;
      const anchor = document.createRange();
      const start = Math.min(caret?.offset ?? fallback.startOffset, node.length - 1);
      anchor.setStart(node, start);
      anchor.setEnd(node, start + 1);
      const scale = frame.height / wall.offsetHeight || 1;
      reading.position.anchor = anchor;
      reading.position.offset = (anchor.getBoundingClientRect().top - frame.top) / scale;
      return;
    }
  }

  function trackMessage(wall){
    if (reading?.wall === wall) return;
    reading?.wall.removeEventListener('scroll', rememberPosition);
    reading = null;
    // An authored canvas scrolls in fixed logical pixels even as it scales.
    if (!wall || wall.classList.contains('canvas-message')) return;
    const content = wall.querySelector('.text-wall-content');
    reading = {wall, content, width:slideshow.clientWidth, height:slideshow.clientHeight};
    rememberPosition();
    wall.addEventListener('scroll', rememberPosition, {passive:true});
  }

  function restorePosition(){
    if (!reading) return;
    const width = slideshow.clientWidth;
    const height = slideshow.clientHeight;
    const {wall, position} = reading;
    if (width === reading.width && height === reading.height) return;
    reading.width = width;
    reading.height = height;
    if (position?.anchor?.startContainer.isConnected){
      const frame = wall.getBoundingClientRect();
      const scale = frame.height / wall.offsetHeight || 1;
      wall.scrollTop += (position.anchor.getBoundingClientRect().top - frame.top) / scale - position.offset;
    } else if (position){
      wall.scrollTop = position.progress * (wall.scrollHeight - wall.clientHeight);
    }
    reading.restoredTop = wall.scrollTop;
  }

  return {
    start(){ actions.parentElement.inert = false; },
    setFullscreenArtwork(active){
      fullscreenButton.replaceChildren(active ? exitFullscreenArtwork : fullscreenArtwork);
    },
    trackMessage,
    restorePosition,
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const overlay   = document.getElementById('curtain-overlay');
  const cLeft     = document.getElementById('curtain-left');
  const cRight    = document.getElementById('curtain-right');
  const beginBtn  = document.getElementById('begin-button');
  const titleBanner = document.getElementById('title-banner');

  const slides    = Array.from(document.querySelectorAll('.slide'));
  const prevBtn   = document.getElementById('prev');
  const nextBtn   = document.getElementById('next');
  const restartBtn = document.getElementById('restart-button');
  const muteBtn = document.getElementById('mute-button');
  const fullscreenBtn = document.getElementById('fullscreen-button');
  const letterPreviewEl = document.getElementById('letter-preview');
  const userAgent = navigator.userAgent;
  const forgePreview = window.letterSmithForgePreview;
  const messagePreview = window.letterSmithMessagePreview;
  if (forgePreview){
    letterPreviewEl.classList.add('ls-forge-preview');
    letterPreviewEl.querySelector('#page-navigation')?.remove();
  }
  // A narrow viewport or a touch screen can also belong to a desktop or tablet.
  const phoneViewer = forgePreview?.phone ?? (
    messagePreview ? messagePreview === 'portrait' : !/\b(?:iPad|Tablet)\b/i.test(userAgent) && (
      /\b(?:iPhone|iPod|Windows Phone)\b/i.test(userAgent) ||
      (/\bAndroid\b/i.test(userAgent) && (navigator.userAgentData?.mobile || /\bMobile\b/i.test(userAgent)))
    )
  );
  const desktopViewer = !phoneViewer && !navigator.userAgentData?.mobile &&
    !/\b(?:Android|iPad|Tablet|Mobile)\b/i.test(userAgent) && navigator.userAgentData?.platform !== 'Android' &&
    !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) &&
    !window.matchMedia('(pointer: coarse) and (hover: none)').matches;
  const letterTransition = letterPreviewEl.dataset.transition || 'classic';
  const turn = document.getElementById('turn');

  const legacyWall = document.getElementById('textWall');
  const messageWalls = Array.from(document.querySelectorAll('.text-wall'));
  let wall         = legacyWall;
  let closeText    = document.getElementById('close-text');
  const openText   = document.getElementById('open-text');
  const pageStatus = document.getElementById('page-status');
  const pageSelector = desktopViewer ? null : document.getElementById('page-selector');
  const phoneStartControls = document.getElementById('phone-start-controls');
  const phoneOpenBtn = document.getElementById('phone-open');
  const phoneStartSound = document.getElementById('phone-start-sound');
  const phoneStartOver = document.getElementById('phone-start-over');
  const phoneControls = document.getElementById('phone-controls');
  const phonePageActions = document.getElementById('phone-page-actions');
  const phoneFinish = document.getElementById('phone-finish');

  const slideshowEl = document.getElementById('slideshow');
  const volumeControl = document.getElementById('volume-control');
  const volIcon   = document.getElementById('volume-icon');
  const volIconImg = document.getElementById('volume-icon-img');
  let music       = document.getElementById('bg-music');
  let musicStandby = document.getElementById('bg-music-standby');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = reducedMotionQuery.matches;
  const motionStyles = getComputedStyle(document.documentElement);
  function motionDuration(property, fallbackMs){
    const raw = motionStyles.getPropertyValue(property).trim();
    const value = Number.parseFloat(raw);
    if (!raw || !Number.isFinite(value)) return fallbackMs;
    return raw.endsWith('s') && !raw.endsWith('ms') ? value * 1000 : value;
  }
  function motionValue(property, fallback){
    return motionStyles.getPropertyValue(property).trim() || fallback;
  }
  const motion = Object.freeze({
    duration: Object.freeze({
      overlay: motionDuration('--duration-overlay', 180),
      major: motionDuration('--duration-major', 640),
      pageTurn: motionDuration('--duration-page-turn', 1250),
      curtain: motionDuration('--duration-curtain', 1500),
    }),
    easing: Object.freeze({
      emphasized: motionValue('--ease-emphasized', 'cubic-bezier(.65,0,.35,1)'),
    }),
    ease(value){
      const t = clamp(value, 0, 1);
      return t * t * (3 - 2 * t);
    },
  });
  const curtainIntroRevealMs = prefersReducedMotion ? 80 : motion.duration.major;
  const curtainOpenMs = prefersReducedMotion ? 140 : motion.duration.curtain;
  const curtainCleanupPadMs = prefersReducedMotion ? 20 : 0;
  const titleBannerDelayMs = prefersReducedMotion ? 80 : 500;
  const titleBannerFadeInMs = prefersReducedMotion ? 10 : 280;
  const titleBannerHoldMs = 3500;
  const titleBannerFadeOutMs = prefersReducedMotion ? 10 : 360;
  const glissSafetyPadMs = prefersReducedMotion ? 120 : 450;
  const musicFadeMs = prefersReducedMotion ? 120 : 900;
  const wallRevealDelayMs = prefersReducedMotion ? 80 : 2200;
  const wallRevealFadeMs = prefersReducedMotion ? 120 : motion.duration.overlay;

  const TOTAL = slides.length;
  let started = false;
  let introControlsLocked = false;
  let idx = 0;
  const imageAnimationStates = new Map();
  let wallClosedByUser = false;
  let wallRevealLocked = false;
  let wallRevealTimer = null;
  let wallRevealUnlockTimer = null;
  let slider = null;
  let desktopControls = null;
  let sideControls = null;
  let stageReady = false;
  let introStarted = false;
  let titleBannerStarted = false;
  let titleBannerRevealTimer = null;
  let titleBannerAutoDismissTimer = null;
  let titleBannerCleanupTimer = null;
  let deferredWarmStarted = false;
  let flipping = false;
  let musicPlaylistIndex = 0;
  let requestedPageId = null;
  let playlistTransitioning = false;
  let playlistTransitionTimer = null;
  const musicLoopDelayMs = 1200;
  const playbackIdentity = document.body.dataset.playbackId;
  const muteStorageKey = 'lettersmith.viewerMuted' + (playbackIdentity ? ':' + playbackIdentity : '');
  const phoneProgressKey = 'lettersmith.phoneProgress:' + (playbackIdentity || location.pathname);
  const phoneReadingScales = [1, 1.15, 1.32, 1.52, 1.75, 2];
  let phoneProgress = phoneViewer ? loadPhoneProgress() : null;
  let phoneReadingSize = phoneProgress?.size ?? 0;
  let phoneScrollPositions = phoneProgress?.scroll ?? [];
  let phoneProgressTimer = null;
  let phoneFinishing = false;
  let phoneFinishTimer = null;
  let phoneReplay = false;
  const phoneReaderViewports = new Map();
  const recoveredImageSources = new Map();
  let viewerMuted = loadViewerMuted();
  let currentVolume = loadVolume0to100();
  let playbackVisible = true;
  let playbackRequested = false;
  let playbackDisposed = false;
  let playbackGeneration = 0;
  const playbackTimers = new Set();
  const playbackFrames = new Set();
  const ownedAudio = new Set([music, musicStandby].filter(Boolean));
  const musicGains = new Map();
  let phoneAudioContext = null;

  const glissSrc = 'gallery/sounds/glissando.mp3';
  const deferredAssets = [
    ...slides.slice(1).map((slide) => ({ as: 'image', href: slide.querySelector('img').getAttribute('src') })),
    { as: 'image', href: 'gallery/controls/ppage.png' },
    { as: 'image', href: 'gallery/controls/npage.png' },
    { as: 'image', href: 'gallery/controls/volon.png' },
    { as: 'image', href: 'gallery/controls/voloff.png' },
    { as: 'image', href: 'gallery/controls/showmessageicon.png' },
    ...((Array.isArray(MUSIC_PLAYLIST) ? MUSIC_PLAYLIST : []).map((href) => ({ as: 'audio', href, type: 'audio/mpeg' }))),
    ...Object.values(TRANSITION_SOUNDS).flat().map((href) => ({ as: 'audio', href, type: 'audio/mpeg' })),
    ...(phoneViewer && prefersReducedMotion ? [] : Object.values(IMAGE_ANIMATIONS).flatMap((config) => (
      Array.isArray(config.frames)
        ? config.frames.map((href) => ({ as: 'image', href }))
        : []
    ))),
  ];

  function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }
  function setHiddenState(el, hidden){ if (el) el.setAttribute('aria-hidden', hidden ? 'true' : 'false'); }
  function setExpandedState(el, expanded){ if (el) el.setAttribute('aria-expanded', expanded ? 'true' : 'false'); }

  function bindPress(el, handler){
    if (!el) return;
    el.addEventListener('click', handler);
    if (el instanceof HTMLButtonElement) return;
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      handler(e);
    });
  }

  function loadPhoneProgress(){
    try{
      const saved = JSON.parse(localStorage.getItem(phoneProgressKey));
      if (!Number.isInteger(saved?.page) || saved.page < 0 || saved.page >= TOTAL) return null;
      return {
        page: saved.page,
        reading: saved.reading === true,
        size: Number.isInteger(saved.size) ? clamp(saved.size, 0, phoneReadingScales.length - 1) : 0,
        scroll: Array.isArray(saved.scroll) ? saved.scroll.slice(0, TOTAL).map(position => (
          Number.isFinite(position?.top) && Number.isFinite(position.range) && Number.isFinite(position.width)
            ? position : null
        )) : [],
      };
    }catch(_){ return null; }
  }
  function savePhoneProgress(){
    clearTimeout(phoneProgressTimer);
    phoneProgressTimer = null;
    if (!phoneViewer || !started || phoneFinishing) return;
    const reading = letterPreviewEl.classList.contains('phone-reading');
    if (reading) rememberPhoneScroll(phoneReaderViewports.get(wall));
    phoneProgress = {page:idx, reading, size:phoneReadingSize, scroll:phoneScrollPositions};
    try{ localStorage.setItem(phoneProgressKey, JSON.stringify(phoneProgress)); }catch(_){ }
  }
  function clearPhoneProgress(){
    clearTimeout(phoneProgressTimer);
    phoneProgressTimer = null;
    phoneProgress = null;
    phoneScrollPositions = [];
    try{ localStorage.removeItem(phoneProgressKey); }catch(_){ }
  }
  function syncPhoneStartControls(replay = false){
    phoneOpenBtn.textContent = replay ? 'Replay' : phoneProgress ? 'Continue' : 'Open Letter';
    phoneStartOver.hidden = !phoneProgress;
    phoneStartControls.hidden = false;
  }
  function hasWallMessage(item){
    return !!item && (item.dataset.hasMessage === undefined ? HAS_MESSAGE : item.dataset.hasMessage === 'true');
  }
  function rememberPhoneScroll(viewport){
    phoneScrollPositions[idx] = {
      top: viewport.scrollTop,
      range: viewport.scrollHeight - viewport.clientHeight,
      width: viewport.clientWidth,
    };
  }
  function syncPhoneReading(open){
    const viewport = phoneReaderViewports.get(wall);
    const wasOpen = letterPreviewEl.classList.contains('phone-reading');
    if (wasOpen && !open) rememberPhoneScroll(viewport);
    letterPreviewEl.classList.toggle('phone-reading', open);
    wall.inert = !open;
    if (open && !wasOpen){
      setSliderOpen(false);
      const position = phoneScrollPositions[idx];
      viewport.scrollTop = position?.width === viewport.clientWidth ? position.top :
        position?.range > 0 ? (position.top / position.range) * (viewport.scrollHeight - viewport.clientHeight) : 0;
    }
  }
  function installPhoneReader(){
    const sizeButtons = [];
    function applySize(){
      letterPreviewEl.style.setProperty('--phone-reading-scale', phoneReadingScales[phoneReadingSize]);
      for (const [smaller, larger] of sizeButtons){
        smaller.disabled = phoneReadingSize === 0;
        larger.disabled = phoneReadingSize === phoneReadingScales.length - 1;
      }
    }
    function changeSize(step){
      const viewport = phoneReaderViewports.get(wall);
      const range = viewport.scrollHeight - viewport.clientHeight;
      const scrollRatio = range > 0 ? viewport.scrollTop / range : 0;
      phoneReadingSize = clamp(phoneReadingSize + step, 0, phoneReadingScales.length - 1);
      applySize();
      viewport.scrollTop = scrollRatio * (viewport.scrollHeight - viewport.clientHeight);
      savePhoneProgress();
    }
    function sizeButton(label, name, step){
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'hud-button';
      button.textContent = label;
      button.setAttribute('aria-label', name);
      button.addEventListener('click', () => changeSize(step));
      return button;
    }
    for (const item of messageWalls){
      let viewport = item.querySelector('.text-wall-viewport');
      if (!viewport){
        viewport = document.createElement('div');
        viewport.className = 'text-wall-viewport';
        viewport.tabIndex = 0;
        viewport.setAttribute('role', 'region');
        viewport.setAttribute('aria-label', 'Message text');
        viewport.append(item.querySelector('.text-wall-content'));
        item.append(viewport);
      }
      phoneReaderViewports.set(item, viewport);
      item.inert = true;
      item.setAttribute('aria-modal', 'true');
      const toolbar = document.createElement('div');
      toolbar.className = 'phone-reader-tools';
      const smaller = sizeButton('A−', 'Decrease text size', -1);
      const larger = sizeButton('A+', 'Increase text size', 1);
      sizeButtons.push([smaller, larger]);
      toolbar.append(smaller, larger, item.querySelector('.hud-button-close'));
      item.prepend(toolbar);
      viewport.addEventListener('scroll', () => {
        if (item !== wall || !item.classList.contains('is-open') || phoneProgressTimer !== null) return;
        phoneProgressTimer = setTimeout(savePhoneProgress, 150);
      }, {passive:true});
    }
    applySize();
  }
  function installPhoneControls(){
    letterPreviewEl.classList.add('phone-viewer');
    document.querySelector('meta[name="viewport"]').content += ', viewport-fit=cover';
    if (!forgePreview){
      overlay.removeAttribute('tabindex');
      overlay.removeAttribute('role');
      overlay.removeAttribute('aria-labelledby');
      syncPhoneStartControls();
    }
    if (fullscreenBtn && !document.fullscreenEnabled) fullscreenBtn.hidden = true;
    slideshowEl.inert = true;

    const navigation = document.getElementById('phone-navigation');
    const pageNavigation = document.getElementById('page-navigation');
    if (pageNavigation) navigation.append(pageNavigation);
    phoneControls.hidden = false;
    installPhoneReader();

    let swipe = null;
    slideshowEl.addEventListener('pointerdown', event => {
      swipe = event.pointerType === 'touch' && event.isPrimary && event.target === slideImageEl(slides[idx])
        ? {id:event.pointerId, x:event.clientX, y:event.clientY} : null;
    }, {passive:true});
    slideshowEl.addEventListener('pointerup', event => {
      if (!swipe || event.pointerId !== swipe.id) return;
      const dx = event.clientX - swipe.x;
      const dy = event.clientY - swipe.y;
      swipe = null;
      if (Math.abs(dx) >= 44 && Math.abs(dx) > 1.4 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, {passive:true});
    slideshowEl.addEventListener('pointercancel', () => { swipe = null; }, {passive:true});
    reducedMotionQuery.addEventListener('change', () => {
      if (started && !phoneFinishing) activateImageAnimation(idx);
    });
  }
  if (phoneViewer) installPhoneControls();

  function installAdaptiveMicroContrast(wall){
    const content = wall.querySelector('.text-wall-content');
    const ownerSlide = wall.closest('.slide') || slides.find((slide) => wall.dataset.pageId && slide.dataset.pageId === wall.dataset.pageId);
    let wallImage = ownerSlide?.querySelector('img') || document.querySelector('[data-page-type="wall"] > img');
    if (!content || !wallImage){
      return { schedule(){} };
    }

    const textNodes = [];
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()){
      if (walker.currentNode.nodeValue && walker.currentNode.nodeValue.trim()){
        textNodes.push(walker.currentNode);
      }
    }
    const segmenter = typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, {granularity:'grapheme'})
      : null;
    const supportsHighlights=!!(window.CSS && CSS.highlights && typeof Highlight!=='undefined');
    const fallbackGlyphs=[];
    function graphemeParts(text){
      let fallbackOffset=0;
      return segmenter
        ? Array.from(segmenter.segment(text),(entry)=>[entry.segment,entry.index])
        : Array.from(text,(character)=>{ const entry=[character,fallbackOffset]; fallbackOffset+=character.length; return entry; });
    }
    if (!supportsHighlights){
      for(const node of textNodes){
        const fragment=document.createDocumentFragment();
        const intended=getComputedStyle(node.parentElement).color;
        for(const [character] of graphemeParts(node.nodeValue||'')){
          if (!character.trim()){
            fragment.appendChild(document.createTextNode(character));
            continue;
          }
          const glyph=document.createElement('span');
          glyph.className='ls-amc-glyph';
          glyph.dataset.intendedColor=intended;
          glyph.textContent=character;
          fragment.appendChild(glyph);
          fallbackGlyphs.push(glyph);
        }
        node.replaceWith(fragment);
      }
    }
    content.dataset.adaptiveContrastMode=supportsHighlights?'highlights':'glyph-spans';
    const style = document.createElement('style');
    style.id = `lettersmith-adaptive-micro-contrast-${wall.id}`;
    document.head.appendChild(style);
    let highlightNames = [];
    let imageSample = null;
    let frame = 0;

    function cssRgb(name, fallback){
      const raw = getComputedStyle(wall).getPropertyValue(name).match(/[\d.]+/g);
      return raw && raw.length >= 3 ? raw.slice(0, 3).map(Number) : fallback;
    }
    function parseColor(raw){
      const values = String(raw || '').match(/[\d.]+/g);
      if (!values || values.length < 3) return [238,234,226,1];
      return [Number(values[0]),Number(values[1]),Number(values[2]),values[3] === undefined ? 1 : Number(values[3])];
    }
    function linear(value){
      const channel = clamp(value, 0, 255) / 255;
      return channel <= .04045 ? channel / 12.92 : Math.pow((channel + .055) / 1.055, 2.4);
    }
    function luminance(rgb){
      return (.2126 * linear(rgb[0])) + (.7152 * linear(rgb[1])) + (.0722 * linear(rgb[2]));
    }
    function ratio(first, second){
      const a = luminance(first), b = luminance(second);
      return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
    }
    function rgbToHsl(rgb){
      const r=rgb[0]/255,g=rgb[1]/255,b=rgb[2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b);
      let h=0,s=0;
      const l=(max+min)/2, delta=max-min;
      if (delta){
        s=delta/(1-Math.abs((2*l)-1));
        if (max===r) h=((g-b)/delta)%6;
        else if (max===g) h=((b-r)/delta)+2;
        else h=((r-g)/delta)+4;
        h=(h*60+360)%360;
      }
      return [h,s,l];
    }
    function hslToRgb(hsl){
      const h=hsl[0],s=hsl[1],l=hsl[2],c=(1-Math.abs((2*l)-1))*s;
      const x=c*(1-Math.abs(((h/60)%2)-1)),m=l-(c/2);
      let rgb;
      if (h<60) rgb=[c,x,0]; else if (h<120) rgb=[x,c,0]; else if (h<180) rgb=[0,c,x];
      else if (h<240) rgb=[0,x,c]; else if (h<300) rgb=[x,0,c]; else rgb=[c,0,x];
      return rgb.map((value)=>Math.round((value+m)*255));
    }
    function adjustedColor(intended, background, maximum){
      const original = intended.slice(0,3);
      const currentRatio = ratio(original, background);
      if (currentRatio >= 7 || maximum <= 0) return original;
      let shift = Math.min(.05, maximum) * clamp((7-currentRatio)/6,0,1);
      shift = Math.floor((shift+1e-12)/.0025)*.0025;
      if (shift <= 0) return original;
      const hsl = rgbToHsl(original);
      hsl[2] = luminance(original) <= luminance(background)
        ? Math.max(0,hsl[2]-shift)
        : Math.min(1,hsl[2]+shift);
      const candidate = hslToRgb(hsl);
      return ratio(candidate,background)+1e-9 < currentRatio ? original : candidate;
    }
    function prepareImage(){
      if (!wallImage.complete || !wallImage.naturalWidth || !wallImage.naturalHeight) return null;
      if (imageSample && imageSample.src === wallImage.currentSrc) return imageSample;
      const scale = Math.min(1,1024/wallImage.naturalWidth,1024/wallImage.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(wallImage.naturalWidth*scale));
      canvas.height = Math.max(1,Math.round(wallImage.naturalHeight*scale));
      const context = canvas.getContext('2d',{willReadFrequently:true});
      try{
        context.drawImage(wallImage,0,0,canvas.width,canvas.height);
        imageSample = {src:wallImage.currentSrc,width:canvas.width,height:canvas.height,data:context.getImageData(0,0,canvas.width,canvas.height).data};
      }catch(_error){ imageSample = null; }
      return imageSample;
    }
    function clearHighlights(){
      if (supportsHighlights){
        highlightNames.forEach((name)=>CSS.highlights.delete(name));
      }
      highlightNames=[];
      style.textContent='';
    }
    function run(){
      frame=0;
      if (!wall.classList.contains('is-open')) return;
      wallImage = (ownerSlide || slides[idx]).querySelector('img');
      const sampleImage=prepareImage();
      if (!sampleImage) return;
      const imageRect=wallImage.getBoundingClientRect(), wallRect=wall.getBoundingClientRect();
      if (!imageRect.width || !imageRect.height || !wallRect.width || !wallRect.height) return;
      const resolved=getComputedStyle(wall);
      const alpha=clamp(Number.parseFloat(resolved.getPropertyValue('--message-overlay-surface-opacity'))||0,0,1);
      const maximum=clamp(Number.parseFloat(resolved.getPropertyValue('--adaptive-max-lightness'))||0,0,.05);
      const center=cssRgb('--message-overlay-center-rgb',[0,0,0]);
      const edge=cssRgb('--message-overlay-edge-rgb',center);
      const groups=new Map();
      let minimumContrast=Infinity;
      function recordContrast(ink,background,opacity){
        const visible=background.map((value,index)=>value+(ink[index]-value)*opacity);
        minimumContrast=Math.min(minimumContrast,ratio(visible,background));
      }
      function reportContrast(){
        wall.dataset.minimumContrast=Number.isFinite(minimumContrast)?String(minimumContrast):'';
      }
      const imageStyle=getComputedStyle(wallImage);
      const imageScale=(imageStyle.objectFit==='cover'?Math.max:Math.min)(
        imageRect.width/wallImage.naturalWidth,imageRect.height/wallImage.naturalHeight);
      const drawnWidth=wallImage.naturalWidth*imageScale,drawnHeight=wallImage.naturalHeight*imageScale;
      const position=imageStyle.objectPosition.split(' ').map(value=>Number.parseFloat(value)/100);
      const imageLeft=imageRect.left+(imageRect.width-drawnWidth)*(Number.isFinite(position[0])?position[0]:.5);
      const imageTop=imageRect.top+(imageRect.height-drawnHeight)*(Number.isFinite(position[1])?position[1]:.5);

      function pixelAt(clientX,clientY){
        const inside=clientX>=Math.max(imageRect.left,imageLeft) && clientX<=Math.min(imageRect.right,imageLeft+drawnWidth) &&
          clientY>=Math.max(imageRect.top,imageTop) && clientY<=Math.min(imageRect.bottom,imageTop+drawnHeight);
        let artwork=[14,14,18];
        if (inside){
          const px=clamp(Math.round(((clientX-imageLeft)/drawnWidth)*(sampleImage.width-1)),0,sampleImage.width-1);
          const py=clamp(Math.round(((clientY-imageTop)/drawnHeight)*(sampleImage.height-1)),0,sampleImage.height-1);
          const offset=((py*sampleImage.width)+px)*4;
          artwork=[sampleImage.data[offset],sampleImage.data[offset+1],sampleImage.data[offset+2]];
        }
        if (alpha<=0) return artwork;
        const nx=clamp((clientX-wallRect.left)/wallRect.width,0,1),ny=clamp((clientY-wallRect.top)/wallRect.height,0,1);
        const distance=Math.min(1,Math.hypot(nx-.5,ny-.43)/.76);
        const surface=center.map((value,index)=>value+((edge[index]-value)*distance));
        return artwork.map((value,index)=>Math.round(value+((surface[index]-value)*alpha)));
      }
      function localBackground(rect){
        const expandX=Math.max(2,rect.width*.15),expandY=Math.max(2,rect.height*.10),samples=[];
        for(let row=0;row<5;row++) for(let column=0;column<5;column++){
          const x=(rect.left-expandX)+((rect.width+(2*expandX))*(column/4));
          const y=(rect.top-expandY)+((rect.height+(2*expandY))*(row/4));
          const rgb=pixelAt(x,y); samples.push([luminance(rgb),rgb]);
        }
        samples.sort((a,b)=>a[0]-b[0]);
        const middle=samples.slice(5,-5);
        return [0,1,2].map((channel)=>Math.round(middle.reduce((sum,item)=>sum+item[1][channel],0)/middle.length));
      }
      function textBackgroundLayers(node){
        const layers=[];
        let element=node.parentElement;
        while(element && element!==content.parentElement){
          const color=parseColor(getComputedStyle(element).backgroundColor);
          if (color[3]>0) layers.push(color);
          if (element===content) break;
          element=element.parentElement;
        }
        return layers.reverse();
      }
      function compositeLayers(background,layers){
        return layers.reduce((current,layer)=>current.map(
          (value,index)=>Math.round(value+((layer[index]-value)*clamp(layer[3],0,1)))
        ),background);
      }
      if (!supportsHighlights){
        for(const glyph of fallbackGlyphs){
          const rect=glyph.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.bottom<wallRect.top || rect.top>wallRect.bottom) continue;
          const intended=parseColor(glyph.dataset.intendedColor);
          const background=compositeLayers(
            localBackground(rect),
            textBackgroundLayers(glyph),
          );
          const adjusted=adjustedColor(intended,background,maximum);
          recordContrast(adjusted,background,intended[3]);
          glyph.style.color=`rgba(${adjusted[0]},${adjusted[1]},${adjusted[2]},${intended[3]})`;
        }
        reportContrast();
        return;
      }
      for(const node of textNodes){
        const text=node.nodeValue||'';
        const intended=parseColor(getComputedStyle(node.parentElement).color);
        const formatBackgrounds=textBackgroundLayers(node);
        const parts=graphemeParts(text);
        for(let partIndex=0;partIndex<parts.length;partIndex++){
          const character=parts[partIndex][0],start=parts[partIndex][1];
          if (!character.trim()) continue;
          const end=start+character.length, range=document.createRange();
          range.setStart(node,start); range.setEnd(node,end);
          const rect=range.getBoundingClientRect();
          if (!rect.width || !rect.height || rect.bottom<wallRect.top || rect.top>wallRect.bottom) continue;
          const background=compositeLayers(localBackground(rect),formatBackgrounds);
          const adjusted=adjustedColor(intended,background,maximum);
          recordContrast(adjusted,background,intended[3]);
          if (adjusted[0]===intended[0] && adjusted[1]===intended[1] && adjusted[2]===intended[2]) continue;
          const color=`rgba(${adjusted[0]},${adjusted[1]},${adjusted[2]},${intended[3]})`;
          if (!groups.has(color)) groups.set(color,[]);
          groups.get(color).push(range);
        }
      }
      clearHighlights();
      const rules=[];
      let index=0;
      for(const [color,ranges] of groups){
        const name=`lettersmith-amc-${wall.id}-${index++}`;
        CSS.highlights.set(name,new Highlight(...ranges));
        highlightNames.push(name);
        rules.push(`#${content.id}::highlight(${name}){color:${color}}`);
      }
      style.textContent=rules.join('\n');
      reportContrast();
    }
    function schedule(){
      if (frame) cancelAnimationFrame(frame);
      frame=requestAnimationFrame(run);
    }
    wall.addEventListener('scroll',schedule,{passive:true});
    wall.querySelector('.text-wall-viewport')?.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    slides.forEach((slide) => slide.querySelector('img').addEventListener('load',()=>{ imageSample=null; schedule(); }));
    return {schedule};
  }

  const contrastControllers = new Map(messageWalls.map((item) => [item, installAdaptiveMicroContrast(item)]));
  const adaptiveMicroContrast = {schedule(){ contrastControllers.get(wall)?.schedule(); }};

  function installUltralinks(wall){
    const content = wall.querySelector('.text-wall-content');
    if (!content) return;
    const links = Array.from(
      content.querySelectorAll('a[href^="ultralink:"],a[href^="hypernote:"]')
    );
    if (!links.length) return;

    const tooltip = document.createElement('div');
    tooltip.id = legacyWall === wall ? 'ultralink-tooltip' : `ultralink-tooltip-${wall.id}`;
    tooltip.className = 'ultralink-tooltip';
    tooltip.setAttribute('role', 'tooltip');
    document.body.appendChild(tooltip);

    function tooltipTheme(){
      if (!wall) return 'theme-dark';
      const resolved = window.getComputedStyle(wall);
      const opacity = Number.parseFloat(
        resolved.getPropertyValue('--message-overlay-opacity')
      );
      if (Number.isFinite(opacity) && opacity <= 0.05){
        return 'theme-minimal';
      }
      const raw = resolved.getPropertyValue('--message-overlay-rgb').trim();
      const channels = raw.match(/[\d.]+/g);
      if (!channels || channels.length < 3) return 'theme-dark';
      const rgb = channels.slice(0, 3).map((value) => clamp(Number(value), 0, 255) / 255);
      const linear = rgb.map((value) => (
        value <= 0.04045
          ? value / 12.92
          : Math.pow((value + 0.055) / 1.055, 2.4)
      ));
      const luminance = (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
      return luminance < 0.42 ? 'theme-paper' : 'theme-dark';
    }
    tooltip.classList.add(tooltipTheme());

    function messageFor(link){
      const href = link.getAttribute('href') || '';
      const match = href.match(/^(?:ultralink|hypernote):(.*)$/i);
      if (!match) return '';
      try { return decodeURIComponent(match[1]); }
      catch (_error) { return match[1]; }
    }

    let activeLink = null;

    function place(link){
      const gap = 10;
      const margin = 16;
      const rect = link.getBoundingClientRect();
      const width = tooltip.offsetWidth;
      const height = tooltip.offsetHeight;
      const left = clamp(
        rect.left + (rect.width / 2) - (width / 2),
        margin,
        Math.max(margin, window.innerWidth - width - margin)
      );
      let top = rect.bottom + gap;
      if (top + height > window.innerHeight - margin){
        top = Math.max(margin, rect.top - height - gap);
      }
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    }

    function show(link){
      const message = link.dataset.ultralinkMessage || messageFor(link);
      if (!message) return;
      activeLink = link;
      tooltip.textContent = message;
      tooltip.style.visibility = 'hidden';
      tooltip.classList.add('is-visible');
      place(link);
      tooltip.style.visibility = '';
    }

    function hide(link){
      if (link && activeLink !== link) return;
      activeLink = null;
      tooltip.classList.remove('is-visible');
    }

    links.forEach((link) => {
      link.dataset.ultralinkMessage = messageFor(link);
      link.setAttribute('role', 'button');
      link.setAttribute('tabindex', '0');
      link.setAttribute('aria-describedby', tooltip.id);
      link.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (activeLink === link) hide(link);
        else show(link);
      });
      link.addEventListener('mouseenter', () => show(link));
      link.addEventListener('mouseleave', () => {
        if (document.activeElement !== link) hide(link);
      });
      link.addEventListener('focus', () => show(link));
      link.addEventListener('blur', () => hide(link));
      link.addEventListener('keydown', (event) => {
        if (event.key === 'Escape'){
          hide(link);
          return;
        }
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (activeLink === link) hide(link);
        else show(link);
      });
    });

    window.addEventListener('scroll', () => activeLink && place(activeLink), true);
    window.addEventListener('resize', () => activeLink && place(activeLink));
    document.addEventListener('pointerdown', (event) => {
      if (!activeLink || activeLink.contains(event.target)) return;
      hide(activeLink);
    });
  }

  function warmDeferredAssets(){
    if (deferredWarmStarted) return;
    deferredWarmStarted = true;
    const warm = () => {
      deferredAssets.forEach((asset) => {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = asset.as;
        link.href = asset.href;
        if (asset.type) link.type = asset.type;
        document.head.appendChild(link);
      });
    };
    if (typeof window.requestIdleCallback === 'function'){
      window.requestIdleCallback(warm, { timeout: prefersReducedMotion ? 120 : 900 });
      return;
    }
    setTimeout(warm, prefersReducedMotion ? 60 : 180);
  }

  function slideImageEl(slide){ return slide ? slide.querySelector('img') : null; }
  function markSlideAssetFailed(slide, img){
    if (!slide || slide.classList.contains('asset-failed')) return;
    slide.classList.add('asset-failed');
    slide.dataset.fallbackLabel = img?.getAttribute('alt') || 'Page image unavailable';
    sideControls?.updateArtwork();
  }

  function installPhoneImageRetry(slide, img){
    const index = Number(slide.dataset.index);
    const fallback = document.createElement('div');
    fallback.className = 'phone-artwork-retry';
    fallback.hidden = true;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hud-button';
    button.textContent = 'Retry Image';
    button.setAttribute('aria-label', `Retry Image — ${img.alt}`);
    fallback.append(button);
    slide.append(fallback);
    let failedSource = '';
    let retry = 0;
    function showFailure(){
      failedSource ||= img.getAttribute('src') || '';
      cancelImageAnimation(index, false);
      markSlideAssetFailed(slide, img);
      button.disabled = false;
      button.textContent = 'Retry Image';
      fallback.hidden = false;
    }
    img.addEventListener('error', showFailure);
    img.addEventListener('load', () => {
      if (!failedSource) return;
      recoveredImageSources.set(failedSource, img.getAttribute('src'));
      failedSource = '';
      slide.classList.remove('asset-failed');
      fallback.hidden = true;
      if (started && idx === index && !phoneFinishing) activateImageAnimation(index);
    });
    button.addEventListener('click', () => {
      if (!failedSource) return;
      const url = new URL(failedSource, location.href);
      if (/^(https?|file):$/.test(url.protocol)) url.searchParams.set('retry', `${Date.now()}-${++retry}`);
      button.disabled = true;
      button.textContent = 'Retrying…';
      img.src = url.href;
    });
    if (img.complete && img.naturalWidth === 0) showFailure();
  }
  function installImageFallbacks(){
    slides.forEach((slide) => {
      const img = slideImageEl(slide);
      if (!img) return;
      if (phoneViewer){ installPhoneImageRetry(slide, img); return; }
      const handleError = () => markSlideAssetFailed(slide, img);
      img.addEventListener('error', handleError, { once: true });
      if (img.complete && img.naturalWidth === 0) handleError();
    });
    [cLeft, cRight].forEach((img) => {
      if (!img) return;
      const handleError = () => {
        img.style.display = 'none';
        overlay.classList.add('curtain-fallback');
      };
      img.addEventListener('error', handleError, { once: true });
      if (img.complete && img.naturalWidth === 0) handleError();
    });
  }

  function waitForImageReady(img){
    if (!img) return Promise.resolve(false);
    if (img.complete){
      if (img.naturalWidth === 0) return Promise.resolve(false);
      if (typeof img.decode === 'function') return img.decode().then(() => true).catch(() => true);
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      img.addEventListener('load', () => resolve(true), { once: true });
      img.addEventListener('error', () => resolve(false), { once: true });
    });
  }

  function waitForCriticalAssets(){
    const criticalImages = [cLeft, cRight, slideImageEl(slides[0])].filter(Boolean);
    const assetWait = Promise.allSettled(criticalImages.map(waitForImageReady));
    const timeoutWait = new Promise((resolve) => setTimeout(resolve, prefersReducedMotion ? 120 : 1600));
    return Promise.race([assetWait, timeoutWait]);
  }

  function imageAnimationConfig(slideIndex){
    const config = IMAGE_ANIMATIONS[String(slideIndex)];
    if (!config) return null;
    if (config.render_mode === 'native_gif'){
      return config.source && config.preview_source ? config : null;
    }
    return Array.isArray(config.frames) && config.frames.length > 1 ? config : null;
  }

  function setAnimationImageSource(image, source){
    if (source) image.src = recoveredImageSources.get(source) || source;
  }
  function cancelImageAnimation(slideIndex, restorePoster = true){
    const state = imageAnimationStates.get(slideIndex);
    if (!state) return;
    state.cancelled = true;
    if (state.timer !== null) clearTimeout(state.timer);
    if (restorePoster && state.config.render_mode === 'native_gif'){
      setAnimationImageSource(state.image, state.config.preview_source);
    }
    state.timer = null;
    imageAnimationStates.delete(slideIndex);
  }

  function showImageAnimationFrame(state, frameIndex){
    if (state.cancelled) return;
    setAnimationImageSource(state.image, state.config.frames[frameIndex]);
  }

  function imageFrameDuration(state, frameIndex){
    const value = Number(state.config.durations_ms?.[frameIndex]);
    const authoredDuration = Number.isFinite(value) && value > 0 ? value : 100;
    const requestedSpeed = Number(state.config.speed_percent);
    const speedPercent = Number.isFinite(requestedSpeed)
      ? Math.min(400, Math.max(25, requestedSpeed))
      : 100;
    return Math.max(1, Math.round(authoredDuration * 100 / speedPercent));
  }

  function scheduleImageAnimation(state, delayMs, callback){
    if (state.cancelled) return;
    state.timer = setTimeout(() => {
      state.timer = null;
      if (!state.cancelled) callback();
    }, Math.max(0, Number(delayMs) || 0));
  }

  function configuredImagePlayCount(config){
    if (config.play_count === 'forever') return Infinity;
    const value = Number.parseInt(String(config.play_count), 10);
    return Number.isFinite(value) && value > 0 ? value : 1;
  }

  function effectiveImagePlayCount(config){
    const configured = configuredImagePlayCount(config);
    if (config.playback_mode !== 'original') return configured;
    const embedded = config.embedded_play_count === 'forever'
      ? Infinity
      : Math.max(1, Number.parseInt(String(config.embedded_play_count), 10) || 1);
    if (configured === Infinity) return embedded;
    return embedded === Infinity ? configured : Math.min(configured, embedded);
  }

  function playImageForward(state, frameIndex){
    const lastFrame = state.config.frames.length - 1;
    showImageAnimationFrame(state, frameIndex);
    scheduleImageAnimation(state, imageFrameDuration(state, frameIndex), () => {
      if (frameIndex < lastFrame){
        playImageForward(state, frameIndex + 1);
        return;
      }
      state.completedForwardPlays += 1;
      if (state.completedForwardPlays >= state.totalForwardPlays){
        // Hard rule: a completed animation stays on its last displayed frame.
        showImageAnimationFrame(state, lastFrame);
        return;
      }
      scheduleImageAnimation(state, state.config.loop_pause_ms, () => {
        if (state.config.playback_mode === 'ping_pong'){
          playImageReverse(state, lastFrame - 1);
        } else {
          playImageForward(state, 0);
        }
      });
    });
  }

  function playImageReverse(state, frameIndex){
    showImageAnimationFrame(state, frameIndex);
    scheduleImageAnimation(state, imageFrameDuration(state, frameIndex), () => {
      if (frameIndex > 0){
        playImageReverse(state, frameIndex - 1);
        return;
      }
      scheduleImageAnimation(
        state,
        state.config.loop_pause_ms,
        () => playImageForward(state, 0),
      );
    });
  }

  function prepareImageAnimation(slideIndex){
    const slide = slides[slideIndex];
    const config = imageAnimationConfig(slideIndex);
    if (!config || (phoneViewer && slide.classList.contains('asset-failed'))) return;
    cancelImageAnimation(slideIndex);
    const image = slideImageEl(slide);
    if (!image) return;
    setAnimationImageSource(image, config.render_mode === 'native_gif' ? config.preview_source : config.frames[0]);
  }

  function activateImageAnimation(slideIndex){
    const slide = slides[slideIndex];
    const config = imageAnimationConfig(slideIndex);
    if (!config || (phoneViewer && slide.classList.contains('asset-failed'))) return;
    if (config.animation_enabled === false || (phoneViewer && reducedMotionQuery.matches)){
      prepareImageAnimation(slideIndex);
      return;
    }
    cancelImageAnimation(slideIndex);
    const image = slideImageEl(slide);
    if (!image) return;
    const state = {
      cancelled: false,
      timer: null,
      image,
      config,
      completedForwardPlays: 0,
      totalForwardPlays: effectiveImagePlayCount(config),
    };
    imageAnimationStates.set(slideIndex, state);
    if (config.render_mode === 'native_gif'){
      setAnimationImageSource(image, config.source);
      return;
    }
    showImageAnimationFrame(state, 0);
    scheduleImageAnimation(
      state,
      config.start_delay_ms,
      () => playImageForward(state, 0),
    );
  }

  function revealStage(){
    if (stageReady) return;
    stageReady = true;
    setHiddenState(slideshowEl, false);
    setHiddenState(volumeControl, false);
    document.body.classList.add('stage-ready');
    const requestedIndex = slides.findIndex((slide) => slide.dataset.pageId === requestedPageId);
    const fallbackIndex = forgePreview ? idx : 0;
    setActiveIndex(requestedIndex < 0 ? fallbackIndex : requestedIndex, { playSound: false });
  }

  function startCurtainIntro(){
    if (introStarted) return;
    introStarted = true;
    warmDeferredAssets();
    function onIntroEnd(e){
      if (e.animationName !== 'curtainIntroFadeIn') return;
      overlay.removeEventListener('animationend', onIntroEnd);
      revealStage();
    }
    overlay.addEventListener('animationend', onIntroEnd);
    setTimeout(revealStage, curtainIntroRevealMs);
    requestAnimationFrame(() => overlay.classList.add('is-visible'));
  }

  function isWallPage(){
    const slide = slides[idx];
    return !!slide && (slide.dataset.pageType === "wall" ||
      (slide.dataset.canonical === 'true' && slide.dataset.pageType === "letter"));
  }
  function selectMessageWall(){
    wall = messageWalls.find((item) => item.dataset.pageId && item.dataset.pageId === slides[idx]?.dataset.pageId) || legacyWall;
    closeText = wall?.querySelector('.hud-button-close') || null;
    if (wall) openText.setAttribute('aria-controls', wall.id);
    else openText.removeAttribute('aria-controls');
  }
  const canvasPages = slides.filter((slide) => slide.dataset.layout).map((slide) => ({
    slide, layout:JSON.parse(slide.dataset.layout),
    wall:messageWalls.find((item) => item.dataset.pageId === slide.dataset.pageId),
  }));
  let layoutIssues = [];
  let layoutFrame = 0;
  function updateCanvasLayouts(){
    const issues = [];
    for (const item of canvasPages){
      const {slide, layout, wall:messageWall} = item;
      const bounds = slide.querySelector('.canvas-bounds').getBoundingClientRect();
      const stage = slide.getBoundingClientRect();
      const canvas = layout.artwork.canvas;
      const scale = Math.min(bounds.width / canvas.width, bounds.height / canvas.height);
      if (!(scale > 0)) continue;
      const left = bounds.left - stage.left + (bounds.width - canvas.width * scale) / 2;
      const top = bounds.top - stage.top + (bounds.height - canvas.height * scale) / 2;
      const properties = {
        '--canvas-left':`${left}px`, '--canvas-top':`${top}px`,
        '--canvas-width':`${canvas.width * scale}px`, '--canvas-height':`${canvas.height * scale}px`,
        '--artwork-fit':layout.artwork.fit,
        '--artwork-x':`${layout.artwork.position.x * 100}%`, '--artwork-y':`${layout.artwork.position.y * 100}%`,
      };
      for (const [key,value] of Object.entries(properties)) slide.style.setProperty(key,value);
      if (!messageWall || !layout.message) continue;
      const {box,padding,text_align} = layout.message;
      const messageProperties = {
        '--canvas-scale':String(scale), '--message-left':`${left + box.x * scale}px`,
        '--message-top':`${top + box.y * scale}px`, '--message-width':`${box.width}px`,
        '--message-height':`${box.height}px`, '--message-align':text_align,
        '--message-padding':`${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px`,
      };
      for (const [key,value] of Object.entries(messageProperties)) messageWall.style.setProperty(key,value);
      const viewport = messageWall.querySelector('.text-wall-viewport');
      const overflow = viewport.scrollHeight > viewport.clientHeight + 1 || viewport.scrollWidth > viewport.clientWidth + 1;
      messageWall.querySelector('.message-overflow-note').hidden = !overflow;
      if (overflow) issues.push({code:'message_overflow',page_id:slide.dataset.pageId,
        message:`Page ${Number(slide.dataset.index) + 1} — ${slide.dataset.pageName}: Message continues in the scrollable text area.`,
        severity:'warning',feature:'messages',blocks_output:false,blocks_preview:false});
    }
    sideControls?.updateArtwork();
    desktopControls?.restorePosition();
    const changed = JSON.stringify(issues) !== JSON.stringify(layoutIssues);
    layoutIssues = issues;
    if (changed) window.dispatchEvent(new CustomEvent('lettersmith-layout', {detail:issues.map((item) => ({...item}))}));
  }
  function scheduleCanvasLayouts(){
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => { layoutFrame = 0; updateCanvasLayouts(); });
  }
  window.addEventListener('resize', scheduleCanvasLayouts);
  document.addEventListener('load', scheduleCanvasLayouts, true);
  document.fonts?.ready.then(scheduleCanvasLayouts);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleCanvasLayouts).observe(slideshowEl);
  scheduleCanvasLayouts();
  function syncPageNavigation(){
    const slide = slides[idx];
    if (desktopViewer) slides.forEach((item) => setHiddenState(item, item !== slide));
    if (pageStatus && slide){
      const name = slide.dataset.pageName || slide.querySelector('img')?.alt || '';
      pageStatus.textContent = `Page ${idx + 1} of ${TOTAL}${name ? ' — ' + name : ''}`;
    }
    if (pageSelector) pageSelector.value = String(idx);
  }
  function setDisabled(btn, disabled){
    btn.disabled = !!disabled;
    btn.setAttribute('aria-disabled', disabled ? 'true' : 'false');
  }
  function syncButtons(){
    const locked = !started || introControlsLocked || wallRevealLocked || flipping || phoneFinishing;
    setDisabled(prevBtn, locked || idx === 0);
    setDisabled(nextBtn, locked || idx === TOTAL - 1);
    if (pageSelector) setDisabled(pageSelector, locked);
    sideControls?.updateArtwork();
    if (phoneViewer){
      phoneFinish.hidden = !started || idx !== TOTAL - 1;
      phonePageActions.hidden = phoneFinish.hidden;
      setDisabled(phoneFinish, locked);
    }
  }

  function clearWallRevealTimers(){
    if (wallRevealTimer !== null){ clearTimeout(wallRevealTimer); wallRevealTimer = null; }
    if (wallRevealUnlockTimer !== null){ clearTimeout(wallRevealUnlockTimer); wallRevealUnlockTimer = null; }
  }
  function setWallOpen(open){
    if (!wall) return;
    wall.classList.toggle('is-open', open);
    setHiddenState(wall, !open);
    openText.classList.toggle('is-visible', !open);
    setHiddenState(openText, open);
    closeText.classList.toggle('is-visible', open);
    setHiddenState(closeText, !open);
    setExpandedState(openText, open);
    if (phoneViewer) syncPhoneReading(open);
    desktopControls?.trackMessage(open ? wall : null);
    if (open){
      adaptiveMicroContrast.schedule();
      setTimeout(()=>adaptiveMicroContrast.schedule(),motion.duration.overlay+24);
    }
  }
  function hideWallDuringRevealDelay(){
    if (!wall) return;
    if (phoneViewer) syncPhoneReading(false);
    desktopControls?.trackMessage(null);
    wall.classList.remove('is-open');
    openText.classList.remove('is-visible');
    closeText.classList.remove('is-visible');
    setHiddenState(wall, true);
    setHiddenState(openText, true);
    setHiddenState(closeText, true);
    setExpandedState(openText, false);
  }
  function unlockWallReveal(){
    wallRevealLocked = false;
    syncButtons();
  }
  function beginWallRevealSequence(){
    clearWallRevealTimers();
    wallRevealLocked = true;
    syncButtons();
    hideWallDuringRevealDelay();
    wallRevealTimer = setTimeout(() => {
      wallRevealTimer = null;
      if (!isWallPage() || wallClosedByUser){ unlockWallReveal(); return; }
      setWallOpen(true);
      wallRevealUnlockTimer = setTimeout(() => {
        wallRevealUnlockTimer = null;
        unlockWallReveal();
      }, wallRevealFadeMs + 120);
    }, wallRevealDelayMs);
  }
  function syncWallUI(){
    const hasMessage = hasWallMessage(wall) && isWallPage();
    if (!hasMessage){
      clearWallRevealTimers();
      wallRevealLocked = false;
      wall?.classList.remove('is-open');
      openText.classList.remove('is-visible');
      closeText?.classList.remove('is-visible');
      setHiddenState(wall, true);
      setHiddenState(openText, true);
      setHiddenState(closeText, true);
      setExpandedState(openText, false);
      syncButtons();
      return;
    }
    if (phoneViewer || wallClosedByUser){
      clearWallRevealTimers();
      wallRevealLocked = false;
      setWallOpen(false);
      syncButtons();
      return;
    }
    beginWallRevealSequence();
  }

  function playOneShot(src, volume01, offset = 0){
    if (!playbackAllowed() || (phoneViewer && (viewerMuted || currentVolume === 0 || phoneFinishing))) return;
    try{
      const a = new Audio(src);
      a.preload = 'auto';
      a.volume = clamp(volume01, 0, 1);
      a.muted = viewerMuted || currentVolume === 0;
      if (offset > 0) a.currentTime = offset;
      const release = () => ownedAudio.delete(a);
      a.addEventListener('error', release, {once:true});
      ownTransientAudio(a);
      playOwnedAudio(a, release);
    }catch(_){ }
  }
  function playTurnSound(goingNext, animated){
    const sounds = TRANSITION_SOUNDS[letterTransition];
    if (!sounds?.length) return;
    if (letterTransition === 'classic'){
      const pick = sounds[Math.floor(Math.random() * sounds.length)];
      playOneShot(pick, music ? musicLevel(music) : 0.5);
      return;
    }
    // Direct jumps and reduced motion use the closing phrase of the cue.
    playOneShot(sounds[goingNext ? 0 : sounds.length - 1], currentVolume / 100, animated ? 0 : .86);
  }

  function setActiveIndex(newIdx, opts = {}){
    const target = clamp(newIdx, 0, TOTAL - 1);
    if (target === idx && opts.force !== true){
      selectMessageWall();
      syncPageNavigation();
      syncButtons();
      syncWallUI();
      if (phoneViewer) savePhoneProgress();
      return;
    }
    clearWallRevealTimers();
    wallRevealLocked = false;
    hideWallDuringRevealDelay();
    document.querySelectorAll('.ultralink-tooltip.is-visible').forEach((item) => item.classList.remove('is-visible'));
    const previous = idx;
    cancelImageAnimation(previous);
    prepareImageAnimation(target);
    idx = target;
    selectMessageWall();
    syncPageNavigation();
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === idx);
      s.classList.remove('ghost', 'peek');
    });
    if (isWallPage()) wallClosedByUser = false;
    if (opts.playSound !== false) playTurnSound(target > previous, false);
    syncButtons();
    syncWallUI();
    if (started) activateImageAnimation(idx);
    if (phoneViewer) savePhoneProgress();
  }

  function clearTurn(){
    turn.hidden = true;
    turn.width = turn.height = 0;
    slideshowEl.classList.remove('page-turning');
    slideshowEl.setAttribute('aria-busy', 'false');
    delete letterPreviewEl.dataset.turnEffect;
    flipping = false;
  }
  function finishTurn(targetIndex){
    setActiveIndex(targetIndex, { playSound: false });
    // Keep the last frame until the newly active DOM page has had a paint.
    requestAnimationFrame(() => {
      if (!flipping) return;
      clearTurn();
      syncButtons();
    });
  }
  function flipTo(targetIndex, preview = false){
    if (!started || flipping || introControlsLocked || wallRevealLocked || phoneFinishing) return;
    const target = clamp(targetIndex, 0, TOTAL - 1);
    if (target === idx) return;
    const goingNext = target > idx;
    const currentSlide = slides[idx];
    const pageSlide = slides[Math.max(idx, target)];
    let frame = null;
    const reduceMotion = phoneViewer ? reducedMotionQuery.matches : prefersReducedMotion;
    const missingArtwork = phoneViewer && [currentSlide, slides[target]].some(slide => slide.classList.contains('asset-failed'));
    if ((!reduceMotion || preview) && !missingArtwork){
      prepareImageAnimation(target);
      const leafIndex = Math.min(idx, target);
      const leafSlide = slides[leafIndex];
      const firstPage = leafIndex === 0;
      const isCover = firstPage || leafSlide.dataset.pageType === 'cover';
      try{
        frame = createPageTurn(turn, slideshowEl, slideImageEl(leafSlide), slideImageEl(pageSlide), isCover, letterTransition, [cLeft, cRight], firstPage);
        if (frame && !frame(goingNext ? 0 : 1)) frame = null;
      }catch(error){
        console.warn('Page turn could not start.', error);
        frame = null;
      }
    }
    playTurnSound(goingNext, !!frame);
    if (!frame){
      setActiveIndex(target, { playSound: false });
      turn.width = turn.height = 0;
      return;
    }

    flipping = true;
    syncButtons();
    hideWallDuringRevealDelay();
    slideshowEl.classList.add('page-turning');
    slideshowEl.setAttribute('aria-busy', 'true');
    letterPreviewEl.dataset.turnEffect = letterTransition;
    currentSlide.classList.add('ghost');
    slides[target].classList.add('peek');
    turn.hidden = false;
    const startedAt = performance.now();
    function animate(now){
      if (!flipping) return;
      const raw = clamp((now - startedAt) / motion.duration.pageTurn, 0, 1);
      let progress = raw;
      if (letterTransition === 'classic'){
        progress = raw < .5 ? motion.ease(raw / .46) / 2 : .5 + motion.ease((raw - .54) / .46) / 2;
      }
      try{
        if (frame(goingNext ? progress : 1 - progress) && raw < 1){
          requestAnimationFrame(animate);
          return;
        }
      }catch(error){
        console.warn('Page turn interrupted.', error);
      }
      finishTurn(target);
    }
    requestAnimationFrame(animate);
  }

  function go(delta){
    if (!started || introControlsLocked || wallRevealLocked || flipping || phoneFinishing) return;
    const target = clamp(idx + delta, 0, TOTAL - 1);
    if (target === idx) return;
    dismissTitleBanner();
    flipTo(target);
  }

  function ensureSlider(){
    if (slider) return slider;
    slider = document.createElement('input');
    slider.type = 'range';
    slider.id = 'volume-slider';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(Math.round(loadVolume0to100()));
    slider.title = 'Volume';
    slider.setAttribute('aria-label', 'Volume level');
    setHiddenState(slider, true);
    volumeControl.appendChild(slider);
    slider.addEventListener('input', () => {
      setVolume0to100(clamp(parseInt(slider.value || '0', 10), 0, 100));
    });
    return slider;
  }
  function loadVolume0to100(){
    const configured = forgePreview?.volume ?? INITIAL_VOLUME;
    const v0 = Number.isFinite(configured) ? configured : 50;
    return clamp(Math.round(v0), 0, 100);
  }
  function loadViewerMuted(){
    if (forgePreview) return false;
    const initialMuted = document.body.dataset.initialMuted === undefined
      ? (typeof INITIAL_MUTED === 'boolean' && INITIAL_MUTED)
      : document.body.dataset.initialMuted === 'true';
    if (!playbackIdentity) return initialMuted;
    try{
      const saved = window.sessionStorage.getItem(muteStorageKey);
      return saved === null ? initialMuted : saved === 'true';
    }catch(_){
      return initialMuted;
    }
  }
  function saveViewerMuted(){
    if (forgePreview || !playbackIdentity) return;
    try{
      window.sessionStorage.setItem(muteStorageKey, viewerMuted ? 'true' : 'false');
    }catch(_){ }
  }
  function setVolume0to100(v){
    const vv = clamp(Math.round(v), 0, 100);
    currentVolume = vv;
    const vol01 = vv / 100;
    const muted = viewerMuted || vv === 0;
    [music, musicStandby].forEach((audio) => {
      if (!audio) return;
      setMusicLevel(audio, vol01);
    });
    ownedAudio.forEach(audio => { audio.muted = muted; });
    volIconImg.src = muted ? 'gallery/controls/voloff.png' : 'gallery/controls/volon.png';
    volIcon.setAttribute('aria-label', muted ? 'Sound (muted)' : 'Sound');
    if (slider) slider.value = String(vv);
    if (phoneViewer) syncMuteButton();
  }

  function syncMuteButton(){
    if (!muteBtn) return;
    if (phoneViewer){
      const soundOn = !viewerMuted && currentVolume > 0;
      for (const button of [phoneStartSound, muteBtn]){
        button.textContent = soundOn ? 'Sound On' : 'Sound Off';
        button.setAttribute('aria-pressed', String(soundOn));
        button.title = soundOn ? 'Mute letter audio' : 'Unmute letter audio';
      }
      return;
    }
    const label = viewerMuted ? 'Unmute' : 'Mute';
    const description = viewerMuted ? 'Unmute letter audio' : 'Mute letter audio';
    muteBtn.textContent = label;
    muteBtn.title = description;
    muteBtn.setAttribute('aria-label', description);
    muteBtn.setAttribute('aria-pressed', viewerMuted ? 'true' : 'false');
  }

  function setViewerMuted(muted){
    viewerMuted = !!muted;
    saveViewerMuted();
    setVolume0to100(currentVolume);
    if (!phoneViewer) syncMuteButton();
  }
  function togglePhoneSound(){
    const enable = viewerMuted || (!forgePreview && currentVolume === 0);
    if (enable && currentVolume === 0 && !forgePreview) currentVolume = loadVolume0to100() || 50;
    setViewerMuted(!enable);
    if (enable && started && !introControlsLocked && !phoneFinishing && music?.paused && ensureInitialMusicSource()){
      preparePhoneAudioGain();
      playbackRequested = true;
      playOwnedAudio(music);
    }
  }

  function playbackAllowed(generation = playbackGeneration){
    return !playbackDisposed && playbackVisible && !document.hidden && generation === playbackGeneration;
  }
  function schedulePlayback(callback, delay){
    const generation = playbackGeneration;
    const timer = setTimeout(() => {
      playbackTimers.delete(timer);
      if (playbackAllowed(generation)) callback();
    }, delay);
    playbackTimers.add(timer);
    return timer;
  }
  function animatePlayback(callback){
    const generation = playbackGeneration;
    const frame = requestAnimationFrame(now => {
      playbackFrames.delete(frame);
      if (playbackAllowed(generation)) callback(now);
    });
    playbackFrames.add(frame);
  }
  function ownTransientAudio(audio){
    ownedAudio.add(audio);
    audio.addEventListener('ended', () => ownedAudio.delete(audio), {once:true});
    return audio;
  }
  function playOwnedAudio(audio, onError){
    const generation = playbackGeneration;
    if (!playbackAllowed(generation)) return;
    const failed = () => {
      if (playbackAllowed(generation) && typeof onError === 'function') onError();
    };
    try{
      Promise.resolve(audio.play()).then(() => {
        if (!playbackAllowed(generation)) audio.pause();
      }).catch(failed);
    }catch(_){ failed(); }
  }
  function stopPlayback(dispose = false){
    playbackGeneration += 1;
    playbackRequested = false;
    playbackDisposed = playbackDisposed || dispose;
    playbackTimers.forEach(timer => clearTimeout(timer));
    playbackFrames.forEach(frame => cancelAnimationFrame(frame));
    playbackTimers.clear();
    playbackFrames.clear();
    playlistTransitionTimer = null;
    playlistTransitioning = false;
    ownedAudio.forEach(audio => {
      try{
        audio.pause();
        if (dispose || (audio !== music && audio !== musicStandby)){
          audio.removeAttribute('src');
          audio.load();
        }
      }catch(_){ }
      if (audio !== music && audio !== musicStandby) ownedAudio.delete(audio);
    });
    document.querySelectorAll('audio,video').forEach(media => {
      try{ media.pause(); }catch(_){ }
    });
    if (started && introControlsLocked){
      introControlsLocked = false;
      overlay.remove();
      if (phoneViewer) slideshowEl.inert = false;
      syncButtons();
    }
    setVolume0to100(currentVolume);
    if (dispose && phoneAudioContext) phoneAudioContext.close().catch(() => {});
  }
  window.letterSmithPlayback = Object.freeze({
    setVisible(visible){
      playbackVisible = !!visible;
      if (!playbackVisible) stopPlayback();
    },
    shutdown(){
      playbackVisible = false;
      stopPlayback(true);
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (phoneViewer) savePhoneProgress();
    stopPlayback();
  });
  window.addEventListener('pagehide', event => {
    if (phoneViewer){
      savePhoneProgress();
      if (event.persisted){ stopPlayback(); return; }
    }
    window.letterSmithPlayback.shutdown();
  });
  window.addEventListener('pageshow', event => {
    if (phoneViewer && event.persisted) resetPhoneLetter(phoneReplay || phoneFinishing);
  });

  function musicSources(){
    return Array.isArray(MUSIC_PLAYLIST) ? MUSIC_PLAYLIST.filter((value) => typeof value === 'string' && value) : [];
  }
  function ensureInitialMusicSource(){
    const sources = musicSources();
    if (!sources.length || !music) return false;
    musicPlaylistIndex = clamp(musicPlaylistIndex, 0, sources.length - 1);
    const wanted = sources[musicPlaylistIndex];
    if (!music.getAttribute('src') || !music.src.endsWith(wanted)) music.src = wanted;
    return true;
  }
  function nextMusicIndex(sources){
    if (!sources.length) return -1;
    return (musicPlaylistIndex + 1) % sources.length;
  }
  function musicLevel(audio){ return musicGains.get(audio)?.gain.value ?? audio.volume; }
  function setMusicLevel(audio, value){
    const gain = musicGains.get(audio);
    if (gain) gain.gain.value = value;
    else audio.volume = value;
  }
  function preparePhoneAudioGain(){
    // iPhone can lock element volume. Route same-origin or embedded music through a gain node.
    if (!phoneAudioContext && window.CSS?.supports('selector(:volume-locked)') && music.matches(':volume-locked') &&
        (location.protocol !== 'file:' || musicSources().every(source => source.startsWith('data:')))){
      try{
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        phoneAudioContext = new AudioContext();
        for (const audio of [music, musicStandby].filter(Boolean)){
          const gain = phoneAudioContext.createGain();
          gain.gain.value = audio.volume;
          audio.volume = 1;
          phoneAudioContext.createMediaElementSource(audio).connect(gain);
          gain.connect(phoneAudioContext.destination);
          musicGains.set(audio, gain);
        }
      }catch(_){ }
    }
    if (phoneAudioContext && phoneAudioContext.state !== 'running'){
      phoneAudioContext.resume().catch(() => {});
    }
  }
  function primePhoneSoundtrack(){
    if (!ensureInitialMusicSource()) return;
    preparePhoneAudioGain();
    // A click can authorize playback for each element before the curtain cue ends.
    const sources = musicSources();
    const players = [music];
    if (musicStandby && sources.length > 1 && Number(MUSIC_CROSSFADE_MS) > 0){
      musicStandby.src = sources[nextMusicIndex(sources)];
      players.push(musicStandby);
    }
    for (const audio of players){
      audio.muted = true;
      setMusicLevel(audio, 0);
      playOwnedAudio(audio);
    }
  }
  function installPlaylistListeners(audio){
    if (!audio) return;
    audio.addEventListener('timeupdate', () => {
      if (!playbackRequested || !playbackAllowed() || audio !== music || playlistTransitioning) return;
      const sources = musicSources();
      const crossfadeMs = Math.max(0, Number(MUSIC_CROSSFADE_MS) || 0);
      if (sources.length < 2 || crossfadeMs <= 0) return;
      if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const remainingMs = (audio.duration - audio.currentTime) * 1000;
      if (remainingMs > 0 && remainingMs <= Math.max(120, crossfadeMs)) crossfadeToNextTrack();
    });
    audio.addEventListener('ended', () => {
      if (!playbackRequested || !playbackAllowed() || audio !== music || playlistTransitioning) return;
      advanceMusicSequence();
    });
  }
  function advanceMusicSequence(){
    const sources = musicSources();
    if (!playbackRequested || !playbackAllowed() || playlistTransitioning || !sources.length || !music) return;
    if (sources.length > 1 && Number(MUSIC_CROSSFADE_MS) > 0){
      crossfadeToNextTrack();
      return;
    }
    const nextIndex = nextMusicIndex(sources);
    playlistTransitioning = true;
    if (playlistTransitionTimer !== null) clearTimeout(playlistTransitionTimer);
    playlistTransitionTimer = schedulePlayback(() => {
      playlistTransitionTimer = null;
      const currentSources = musicSources();
      if (!music || !currentSources.length){
        playlistTransitioning = false;
        return;
      }
      musicPlaylistIndex = nextIndex % currentSources.length;
      const wanted = currentSources[musicPlaylistIndex];
      try{
        if (!music.getAttribute('src') || !music.src.endsWith(wanted)) music.src = wanted;
        music.currentTime = 0;
        setMusicLevel(music, clamp(currentVolume / 100, 0, 1));
        music.muted = viewerMuted || currentVolume === 0;
        playOwnedAudio(music);
      }catch(_){ }
      playlistTransitioning = false;
    }, musicLoopDelayMs);
  }
  function crossfadeToNextTrack(){
    const sources = musicSources();
    if (!playbackRequested || !playbackAllowed() || playlistTransitioning || !sources.length || !music || !musicStandby) return;
    playlistTransitioning = true;
    const nextIndex = nextMusicIndex(sources);
    const target = clamp(currentVolume / 100, 0, 1);
    const muted = viewerMuted || target === 0;
    musicStandby.src = sources[nextIndex];
    musicStandby.currentTime = 0;
    setMusicLevel(musicStandby, 0);
    musicStandby.muted = muted;
    const duration = Math.max(120, Number(MUSIC_CROSSFADE_MS) || 1000);
    const startedAt = performance.now();
    playOwnedAudio(musicStandby, () => {
      playlistTransitioning = false;
    });
    function step(now){
      if (!playlistTransitioning) return;
      const t = clamp((now - startedAt) / duration, 0, 1);
      const volume = clamp(currentVolume / 100, 0, 1);
      const effectiveMuted = viewerMuted || volume === 0;
      setMusicLevel(music, volume * (1 - t));
      setMusicLevel(musicStandby, volume * t);
      if (t < 1){ animatePlayback(step); return; }
      music.pause();
      music.currentTime = 0;
      const previous = music;
      music = musicStandby;
      musicStandby = previous;
      musicPlaylistIndex = nextIndex;
      setMusicLevel(music, volume);
      music.muted = effectiveMuted;
      setMusicLevel(musicStandby, volume);
      musicStandby.muted = effectiveMuted;
      playlistTransitioning = false;
    }
    animatePlayback(step);
  }
  installPlaylistListeners(music);
  installPlaylistListeners(musicStandby);
  function setSliderOpen(open){
    const shouldOpen = !!open;
    volumeControl.classList.toggle('slider-open', shouldOpen);
    setExpandedState(volIcon, shouldOpen);
    if (slider) setHiddenState(slider, !shouldOpen);
    sideControls?.setSoundOpen(shouldOpen);
  }

  function glissDurationMs(audioEl){
    const d = audioEl && Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
    if (d > 0.25) return Math.round(d * 1000);
    return curtainOpenMs;
  }
  function runCurtainMotion(onDone){
    const openMs = curtainOpenMs;
    overlay.style.opacity = '1';
    overlay.style.animation = 'none';
    overlay.style.background = 'transparent';
    cLeft.style.opacity = '1';
    cRight.style.opacity = '1';
    cLeft.style.transform = 'translateX(0)';
    cRight.style.transform = 'translateX(0)';
    cLeft.style.animation = 'none';
    cRight.style.animation = 'none';
    void cLeft.offsetWidth;
    cLeft.style.animation = `curtainLeftOut ${openMs}ms ${motion.easing.emphasized} forwards`;
    cRight.style.animation = `curtainRightOut ${openMs}ms ${motion.easing.emphasized} forwards`;
    schedulePlayback(() => {
      overlay.style.pointerEvents = 'none';
      overlay.setAttribute('aria-hidden', 'true');
      overlay.remove();
      if (typeof onDone === 'function') onDone();
    }, openMs + curtainCleanupPadMs);
    return openMs;
  }
  function runTitleBanner(){
    if (titleBannerStarted) return;
    titleBannerStarted = true;
    titleBannerRevealTimer = setTimeout(() => {
      titleBannerRevealTimer = null;
      beginBtn.classList.add('is-dismissed');
      titleBanner.setAttribute('aria-hidden', 'false');
      titleBanner.classList.add('is-showing');
      titleBannerAutoDismissTimer = setTimeout(() => {
        titleBannerAutoDismissTimer = null;
        dismissTitleBanner();
      }, titleBannerFadeInMs + titleBannerHoldMs);
    }, titleBannerDelayMs);
  }
  function dismissTitleBanner(){
    if (titleBannerRevealTimer !== null){
      clearTimeout(titleBannerRevealTimer);
      titleBannerRevealTimer = null;
    }
    if (titleBannerAutoDismissTimer !== null){
      clearTimeout(titleBannerAutoDismissTimer);
      titleBannerAutoDismissTimer = null;
    }
    if (titleBannerCleanupTimer !== null){
      clearTimeout(titleBannerCleanupTimer);
      titleBannerCleanupTimer = null;
    }
    beginBtn.classList.add('is-dismissed');
    titleBanner.classList.remove('is-showing');
    if (titleBanner.getAttribute('aria-hidden') === 'true') return;
    titleBanner.classList.add('is-hiding');
    titleBannerCleanupTimer = setTimeout(() => {
      titleBannerCleanupTimer = null;
      titleBanner.classList.remove('is-hiding');
      titleBanner.setAttribute('aria-hidden', 'true');
    }, titleBannerFadeOutMs);
  }
  function beginLetter(){
    started = true;
    syncButtons();
    revealStage();
    activateImageAnimation(idx);
    overlay.removeAttribute('tabindex');
    if (fullscreenBtn) fullscreenBtn.inert = false;
    desktopControls?.start();
  }
  function resetPhoneLetter(replay){
    clearTimeout(phoneFinishTimer);
    phoneFinishTimer = null;
    started = false;
    introControlsLocked = false;
    phoneFinishing = false;
    phoneReplay = replay;
    stopPlayback();
    musicPlaylistIndex = 0;
    dismissTitleBanner();
    titleBannerStarted = false;
    clearTurn();
    cancelImageAnimation(idx);
    setActiveIndex(0, {playSound:false, force:true});
    setSliderOpen(false);
    stageReady = false;
    document.body.classList.remove('stage-ready');
    slideshowEl.inert = true;
    setHiddenState(slideshowEl, true);
    setHiddenState(volumeControl, true);
    if (fullscreenBtn) fullscreenBtn.inert = true;
    overlay.style.animation = 'none';
    overlay.style.opacity = '1';
    overlay.style.background = '';
    overlay.style.pointerEvents = '';
    for (const panel of [cLeft, cRight]){
      panel.style.animation = 'none';
      panel.style.opacity = '1';
      panel.style.transform = 'translateX(0)';
    }
    letterPreviewEl.append(overlay);
    setHiddenState(overlay, false);
    if (forgePreview){
      overlay.tabIndex = 0;
      overlay.focus({preventScroll:true});
    } else {
      syncPhoneStartControls(replay);
      phoneOpenBtn.focus({preventScroll:true});
    }
  }
  function finishPhoneLetter(){
    if (phoneFinish.disabled || phoneFinish.hidden) return;
    phoneFinishing = true;
    clearPhoneProgress();
    dismissTitleBanner();
    setSliderOpen(false);
    syncButtons();
    slideshowEl.inert = true;
    if (fullscreenBtn) fullscreenBtn.inert = true;

    playbackRequested = false;
    playlistTransitioning = false;
    clearTimeout(playlistTransitionTimer);
    playbackTimers.delete(playlistTransitionTimer);
    playlistTransitionTimer = null;
    const duration = reducedMotionQuery.matches ? 140 : motion.duration.curtain;
    const fading = [music, musicStandby].filter(audio => audio && !audio.paused).map(audio => [audio, musicLevel(audio)]);
    const startedAt = performance.now();
    function fade(now){
      const progress = clamp((now - startedAt) / Math.min(duration, musicFadeMs), 0, 1);
      for (const [audio, level] of fading) setMusicLevel(audio, level * (1 - progress));
      if (progress < 1){
        animatePlayback(fade);
      } else {
        for (const [audio] of fading) audio.pause();
      }
    }
    if (fading.length) animatePlayback(fade);

    overlay.style.pointerEvents = '';
    overlay.style.animation = 'none';
    for (const panel of [cLeft, cRight]) panel.style.animation = 'none';
    letterPreviewEl.append(overlay);
    void overlay.offsetWidth;
    cLeft.style.animation = `curtainLeftOut ${duration}ms ${motion.easing.emphasized} reverse both`;
    cRight.style.animation = `curtainRightOut ${duration}ms ${motion.easing.emphasized} reverse both`;
    if (overlay.classList.contains('curtain-fallback')){
      overlay.style.background = '';
      overlay.style.animation = `curtainIntroFadeIn ${duration}ms ${motion.easing.emphasized} both`;
    }
    phoneFinishTimer = setTimeout(() => resetPhoneLetter(true), duration);
  }
  function openCurtain(progress = null, resumePreview = false){
    if (started || phoneFinishing || !playbackAllowed()) return;
    const generation = playbackGeneration;
    introControlsLocked = true;
    beginLetter();
    if (phoneViewer){
      phoneReplay = false;
      phoneStartControls.hidden = true;
      setActiveIndex(progress?.page ?? (forgePreview ? idx : 0), {playSound:false});
      if (progress?.reading && isWallPage() && hasWallMessage(wall)) setWallOpen(true);
      savePhoneProgress();
      primePhoneSoundtrack();
    }
    if (!resumePreview) runTitleBanner();

    let musicStarted = false;
    let glissDone = false;
    let curtainDone = false;
    let introMotionStarted = false;
    let safetyTimer = null;

    function tryUnlockIntroControls(){
      if (!glissDone || !curtainDone) return;
      introControlsLocked = false;
      if (phoneViewer){
        slideshowEl.inert = false;
        if (wall?.classList.contains('is-open')) closeText?.focus({preventScroll:true});
      }
      syncButtons();
    }
    function startMusicAfterGliss(){
      if (musicStarted || !playbackAllowed(generation)) return;
      musicStarted = true;
      glissDone = true;
      if (safetyTimer !== null){ clearTimeout(safetyTimer); playbackTimers.delete(safetyTimer); safetyTimer = null; }
      const v = currentVolume;
      if (phoneViewer) musicStandby?.pause();
      else setVolume0to100(v);
      if (!ensureInitialMusicSource()){
        tryUnlockIntroControls();
        return;
      }
      playbackRequested = true;
      try{
        music.currentTime = 0;
        setMusicLevel(music, 0);
        music.muted = viewerMuted || v === 0;
        playOwnedAudio(music);
      }catch(_){ }
      const start = performance.now();
      function fadeStep(now){
        if (!playbackRequested) return;
        const t = clamp((now - start) / musicFadeMs, 0, 1);
        const e = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
        setMusicLevel(music, clamp(currentVolume / 100, 0, 1) * e);
        if (t < 1) animatePlayback(fadeStep);
      }
      animatePlayback(fadeStep);
      tryUnlockIntroControls();
    }
    function beginGlissAndCurtain(g){
      if (introMotionStarted || !playbackAllowed(generation)) return;
      introMotionStarted = true;
      const openMs = runCurtainMotion(() => {
        curtainDone = true;
        tryUnlockIntroControls();
      });
      if (g){
        try{
          g.currentTime = 0;
          playOwnedAudio(g, startMusicAfterGliss);
        }catch(_){ startMusicAfterGliss(); }
      }
      const glissWaitMs = Math.max(openMs, glissDurationMs(g));
      safetyTimer = schedulePlayback(startMusicAfterGliss, glissWaitMs + glissSafetyPadMs);
    }
    if (resumePreview){
      overlay.remove();
      curtainDone = true;
      startMusicAfterGliss();
      return;
    }
    if (phoneViewer && (viewerMuted || currentVolume === 0)){
      beginGlissAndCurtain(null);
      startMusicAfterGliss();
      return;
    }
    try{
      const g = ownTransientAudio(new Audio(glissSrc));
      g.preload = 'auto';
      g.volume = 0.10;
      g.muted = viewerMuted || currentVolume === 0;
      g.addEventListener('ended', startMusicAfterGliss, { once: true });
      g.addEventListener('error', () => { beginGlissAndCurtain(g); startMusicAfterGliss(); }, { once: true });
      if (phoneViewer){ beginGlissAndCurtain(g); return; }
      g.addEventListener('loadedmetadata', () => beginGlissAndCurtain(g), { once: true });
      g.load();
      schedulePlayback(() => beginGlissAndCurtain(g), 250);
    }catch(_){
      const openMs = runCurtainMotion(() => { curtainDone = true; tryUnlockIntroControls(); });
      schedulePlayback(startMusicAfterGliss, openMs);
    }
  }

  // Suppress native caret placement/selection; only the completed click starts
  // playback, keeping the gesture on the overlay until release (including touch).
  overlay.addEventListener('pointerdown', (e) => {
    if (phoneViewer && !forgePreview) return;
    e.preventDefault();
    e.stopPropagation();
  });
  bindPress(overlay, (e) => {
    if (phoneViewer && !forgePreview) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) openCurtain();
  });
  if (phoneViewer){
    phoneOpenBtn.addEventListener('click', () => openCurtain(phoneProgress));
    phoneStartOver.addEventListener('click', () => { clearPhoneProgress(); openCurtain({page:0}); });
    phoneStartSound.addEventListener('click', togglePhoneSound);
    phoneFinish.addEventListener('click', finishPhoneLetter);
  }
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  if (pageSelector){
    pageSelector.addEventListener('change', () => {
      const target = Number(pageSelector.value);
      if (Number.isInteger(target) && target >= 0 && target < TOTAL){
        dismissTitleBanner();
        setActiveIndex(target);
      }
    });
  }
  window.LetterSmithViewer = Object.freeze({
    goToPage(pageId){
      const target = slides.findIndex((slide) => slide.dataset.pageId === String(pageId));
      if (target < 0 || flipping) return false;
      requestedPageId = String(pageId);
      if (started) dismissTitleBanner();
      setActiveIndex(target, {playSound:false});
      return true;
    },
    previewMessage(pageId){
      if (!messagePreview || !this.goToPage(pageId)) return false;
      letterPreviewEl.classList.add('ls-message-preview');
      introStarted = true;
      if (!started) beginLetter();
      overlay.remove();
      slideshowEl.inert = false;
      clearWallRevealTimers();
      unlockWallReveal();
      if (isWallPage() && hasWallMessage(wall)) setWallOpen(true);
      return true;
    },
    previewTurn(fromId, toId){
      const from = slides.findIndex(slide => slide.dataset.pageId === String(fromId));
      const to = slides.findIndex(slide => slide.dataset.pageId === String(toId));
      if (from < 0 || to < 0 || Math.abs(from - to) !== 1 || flipping) return false;
      requestAnimationFrame(() => {
        if (!playbackAllowed() || flipping) return;
        if (!started){
          requestedPageId = String(fromId);
          introStarted = true;
          beginLetter();
          overlay.remove();
        }
        dismissTitleBanner();
        setActiveIndex(from, {playSound:false});
        clearWallRevealTimers();
        unlockWallReveal();
        const images = [from, to].map(index => slideImageEl(slides[index]));
        Promise.allSettled(images.map(image => image?.decode())).then(() => {
          if (idx === from && playbackAllowed()) flipTo(to, true);
        });
      });
      return true;
    },
    currentPageId(){ return slides[idx]?.dataset.pageId || null; },
    layoutIssues(){ updateCanvasLayouts(); return layoutIssues.map((item) => ({...item})); },
  });
  if (restartBtn){
    restartBtn.addEventListener('click', () => {
      if (phoneViewer){
        clearPhoneProgress();
        resetPhoneLetter(false);
      } else {
        window.location.reload();
      }
    });
  }
  if (muteBtn){
    muteBtn.addEventListener('click', () => {
      if (phoneViewer) togglePhoneSound();
      else setViewerMuted(!viewerMuted);
    });
  }
  if (fullscreenBtn){
    fullscreenBtn.addEventListener('click', async () => {
      try{
        if (document.fullscreenElement === letterPreviewEl){
          await document.exitFullscreen();
        } else {
          await letterPreviewEl.requestFullscreen();
        }
      }catch(err){
        console.warn('Fullscreen request failed', err);
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const active = document.fullscreenElement === letterPreviewEl;
      if (desktopControls) desktopControls.setFullscreenArtwork(active);
      else fullscreenBtn.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
      fullscreenBtn.title = active ? 'Exit fullscreen' : 'Enter fullscreen';
      fullscreenBtn.setAttribute('aria-label', fullscreenBtn.title);
    });
  }
  window.addEventListener('keydown', (e) => {
    if (!started || introControlsLocked || wallRevealLocked || phoneFinishing) return;
    if (phoneViewer){
      if (letterPreviewEl.classList.contains('phone-reading')){
        if (e.key === 'Escape') closeText?.click();
        return;
      }
    }
    if ((phoneViewer || desktopViewer) && e.target instanceof Element && e.target.closest('select,input')) return;
    if (e.key === 'ArrowLeft'){
      e.preventDefault();
      go(-1);
    } else if (e.key === 'ArrowRight'){
      e.preventDefault();
      go(1);
    } else if (e.key === 'Escape'){
      if (isWallPage() && wall.classList.contains('is-open')){
        setWallOpen(false);
        wallClosedByUser = true;
        openText.focus({preventScroll:true});
      }
    }
  });
  messageWalls.forEach((item) => {
    const button = item.querySelector('.hud-button-close');
    button?.addEventListener('click', () => {
      if (!isWallPage() || item !== wall) return;
      clearWallRevealTimers();
      wallRevealLocked = false;
      setWallOpen(false);
      wallClosedByUser = true;
      syncButtons();
      if (phoneViewer) savePhoneProgress();
      openText.focus({preventScroll:true});
    });
  });
  bindPress(openText, () => {
    if (!isWallPage()) return;
    clearWallRevealTimers();
    wallRevealLocked = false;
    setWallOpen(true);
    wallClosedByUser = false;
    syncButtons();
    if (phoneViewer) savePhoneProgress();
    closeText?.focus({preventScroll:true});
  });
  bindPress(volIcon, () => {
    const s = ensureSlider();
    const shouldOpen = !volumeControl.classList.contains('slider-open');
    setSliderOpen(shouldOpen);
    if (shouldOpen) s.focus({preventScroll:true});
  });

  ensureSlider();
  sideControls = installViewerSideControls(slideshowEl, {
    volumeControl, slider, muteButton:muteBtn, soundButton:volIcon, openText, desktopViewer,
    currentArtwork:() => slideImageEl(slides[idx]), closeSound:() => setSliderOpen(false),
  });
  if (desktopViewer) desktopControls = installDesktopViewer(letterPreviewEl, {
    slideshow:slideshowEl, restartButton:restartBtn, fullscreenButton:fullscreenBtn,
  });
  setSliderOpen(false);
  syncMuteButton();
  setVolume0to100(loadVolume0to100());
  messageWalls.forEach((item) => {
    setHiddenState(item, true);
    setHiddenState(item.querySelector('.hud-button-close'), true);
  });
  setHiddenState(openText, true);
  setHiddenState(closeText, true);
  setExpandedState(openText, false);
  try{
    messageWalls.forEach(installUltralinks);
  }catch(error){
    console.error('Ultralink setup failed', error);
  }
  installImageFallbacks();
  if (forgePreview){
    forgePreview.setVolume = setVolume0to100;
    forgePreview.position = () => [idx, started && !phoneFinishing];
    if (Number.isInteger(forgePreview.page) && forgePreview.page >= 0 && forgePreview.page < TOTAL){
      setActiveIndex(forgePreview.page, {playSound:false});
    }
  }
  if (forgePreview?.opened && playbackAllowed()){
    document.getElementById("loading-status")?.setAttribute("hidden", "");
    introStarted = true;
    warmDeferredAssets();
    openCurtain({page:idx}, true);
  } else {
    waitForCriticalAssets().finally(() => {
      document.getElementById("loading-status")?.setAttribute("hidden", "");
      startCurtainIntro();
    });
  }
});
