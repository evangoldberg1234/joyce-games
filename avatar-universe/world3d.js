/* Small WebGL world for JOYCE'S WORLD. No network. Real 3D meshes, orbit, and walking. */
(function (root) {
  var views = [];
  var raf = 0;
  var keys = { f: 0, b: 0, l: 0, r: 0 };

  function identity(m) {
    m[0] = 1; m[1] = 0; m[2] = 0; m[3] = 0;
    m[4] = 0; m[5] = 1; m[6] = 0; m[7] = 0;
    m[8] = 0; m[9] = 0; m[10] = 1; m[11] = 0;
    m[12] = 0; m[13] = 0; m[14] = 0; m[15] = 1;
    return m;
  }

  function multiply(out, a, b) {
    var a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    var a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    var a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    var a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    var i, b0, b1, b2, b3;
    for (i = 0; i < 4; i++) {
      b0 = b[i * 4];
      b1 = b[i * 4 + 1];
      b2 = b[i * 4 + 2];
      b3 = b[i * 4 + 3];
      out[i * 4] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      out[i * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      out[i * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      out[i * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return out;
  }

  function perspective(out, fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2);
    var nf = 1 / (near - far);
    out[0] = f / aspect;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = f;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[14] = 2 * far * near * nf;
    out[15] = 0;
    return out;
  }

  function lookAt(out, ex, ey, ez, cx, cy, cz) {
    var zx = ex - cx;
    var zy = ey - cy;
    var zz = ez - cz;
    var len = Math.sqrt(zx * zx + zy * zy + zz * zz) || 1;
    zx /= len; zy /= len; zz /= len;
    var xx = zz;
    var xy = 0;
    var xz = -zx;
    len = Math.sqrt(xx * xx + xy * xy + xz * xz) || 1;
    xx /= len; xy /= len; xz /= len;
    var yx = zy * xz - zz * xy;
    var yy = zz * xx - zx * xz;
    var yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = xy; out[2] = xz; out[3] = 0;
    out[4] = yx; out[5] = yy; out[6] = yz; out[7] = 0;
    out[8] = zx; out[9] = zy; out[10] = zz; out[11] = 0;
    out[12] = -(xx * ex + xy * ey + xz * ez);
    out[13] = -(yx * ex + yy * ey + yz * ez);
    out[14] = -(zx * ex + zy * ey + zz * ez);
    out[15] = 1;
    return out;
  }

  function invert(out, a) {
    var a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    var a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    var a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    var a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    var b00 = a00 * a11 - a01 * a10;
    var b01 = a00 * a12 - a02 * a10;
    var b02 = a00 * a13 - a03 * a10;
    var b03 = a01 * a12 - a02 * a11;
    var b04 = a01 * a13 - a03 * a11;
    var b05 = a02 * a13 - a03 * a12;
    var b06 = a20 * a31 - a21 * a30;
    var b07 = a20 * a32 - a22 * a30;
    var b08 = a20 * a33 - a23 * a30;
    var b09 = a21 * a32 - a22 * a31;
    var b10 = a21 * a33 - a23 * a31;
    var b11 = a22 * a33 - a23 * a32;
    var det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!det) return null;
    det = 1 / det;
    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
    return out;
  }

  function compose(out, x, y, z, ry, sx, sy, sz) {
    var c = Math.cos(ry || 0);
    var s = Math.sin(ry || 0);
    out[0] = c * sx;
    out[1] = 0;
    out[2] = -s * sx;
    out[3] = 0;
    out[4] = 0;
    out[5] = sy;
    out[6] = 0;
    out[7] = 0;
    out[8] = s * sz;
    out[9] = 0;
    out[10] = c * sz;
    out[11] = 0;
    out[12] = x;
    out[13] = y;
    out[14] = z;
    out[15] = 1;
    return out;
  }

  function rgb(hex) {
    var h = String(hex || "#ffffff").replace("#", "");
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n)) n = 0xffffff;
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  function catColor(list, id, fallback) {
    var cat = root.AUCatalog;
    var item = cat && cat.byId(list, id);
    return rgb(item && item.color ? item.color : fallback);
  }

  function pushFace(data, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz) {
    var verts = [ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz];
    var i;
    for (i = 0; i < verts.length; i += 3) {
      data.push(verts[i], verts[i + 1], verts[i + 2], nx, ny, nz);
    }
  }

  function boxData() {
    var d = [];
    var h = 0.5;
    pushFace(d, -h, -h, h, h, -h, h, h, h, h, -h, h, h, 0, 0, 1);
    pushFace(d, h, -h, -h, -h, -h, -h, -h, h, -h, h, h, -h, 0, 0, -1);
    pushFace(d, -h, h, h, h, h, h, h, h, -h, -h, h, -h, 0, 1, 0);
    pushFace(d, -h, -h, -h, h, -h, -h, h, -h, h, -h, -h, h, 0, -1, 0);
    pushFace(d, h, -h, h, h, -h, -h, h, h, -h, h, h, h, 1, 0, 0);
    pushFace(d, -h, -h, -h, -h, -h, h, -h, h, h, -h, h, -h, -1, 0, 0);
    return new Float32Array(d);
  }

  function sphereData() {
    var stacks = 8;
    var slices = 12;
    var d = [];
    var lat, lon;
    for (lat = 0; lat < stacks; lat++) {
      var v0 = lat / stacks;
      var v1 = (lat + 1) / stacks;
      var p0 = v0 * Math.PI;
      var p1 = v1 * Math.PI;
      for (lon = 0; lon < slices; lon++) {
        var u0 = lon / slices;
        var u1 = (lon + 1) / slices;
        var t0 = u0 * Math.PI * 2;
        var t1 = u1 * Math.PI * 2;
        function vert(p, t) {
          var x = Math.sin(p) * Math.cos(t) * 0.5;
          var y = Math.cos(p) * 0.5;
          var z = Math.sin(p) * Math.sin(t) * 0.5;
          return [x, y, z, x * 2, y * 2, z * 2];
        }
        var a = vert(p0, t0);
        var b = vert(p0, t1);
        var c = vert(p1, t1);
        var e = vert(p1, t0);
        var tri = [a, b, c, a, c, e];
        var i;
        for (i = 0; i < tri.length; i++) {
          d.push(tri[i][0], tri[i][1], tri[i][2], tri[i][3], tri[i][4], tri[i][5]);
        }
      }
    }
    return new Float32Array(d);
  }

  function cylData() {
    var sides = 12;
    var d = [];
    var i;
    for (i = 0; i < sides; i++) {
      var a0 = i / sides * Math.PI * 2;
      var a1 = (i + 1) / sides * Math.PI * 2;
      var x0 = Math.cos(a0) * 0.5;
      var z0 = Math.sin(a0) * 0.5;
      var x1 = Math.cos(a1) * 0.5;
      var z1 = Math.sin(a1) * 0.5;
      pushFace(d, x0, -0.5, z0, x1, -0.5, z1, x1, 0.5, z1, x0, 0.5, z0, x0 + x1, 0, z0 + z1);
      d.push(0, 0.5, 0, 0, 1, 0, x0, 0.5, z0, 0, 1, 0, x1, 0.5, z1, 0, 1, 0);
      d.push(0, -0.5, 0, 0, -1, 0, x1, -0.5, z1, 0, -1, 0, x0, -0.5, z0, 0, -1, 0);
    }
    return new Float32Array(d);
  }

  function node(mesh, x, y, z, sx, sy, sz, color, ry) {
    return { mesh: mesh, x: x, y: y, z: z, sx: sx, sy: sy, sz: sz, ry: ry || 0, color: color };
  }

  function avatarNodes(av, x, z, ry, hop) {
    var cat = root.AUCatalog || {};
    av = av || {};
    var skin = catColor(cat.skins, av.skin, "#fdc9a3");
    var hair = catColor(cat.hairColors, av.hairColor, "#7b4bff");
    var cloth = catColor(cat.clothColors, av.outfitColor, "#ff5d8f");
    var nodes = [];
    var y = 0;
    nodes.push(node("cyl", x, 0.28, z, 0.16, 0.5, 0.16, skin, ry));
    nodes.push(node("cyl", x + Math.sin(ry) * 0.12, 0.28, z + Math.cos(ry) * 0.12, 0.16, 0.5, 0.16, skin, ry));
    nodes.push(node("box", x + Math.sin(ry) * 0.06, 0.78, z + Math.cos(ry) * 0.06, 0.42, 0.48, 0.26, cloth, ry));
    nodes.push(node("sphere", x + Math.sin(ry) * 0.06, 1.22, z + Math.cos(ry) * 0.06, 0.36, 0.36, 0.36, skin, ry));
    if (av.hair && av.hair !== "bald") {
      nodes.push(node("sphere", x + Math.sin(ry) * 0.06, 1.36, z + Math.cos(ry) * 0.06, 0.4, 0.28, 0.4, hair, ry));
    }
    if (av.hat && av.hat !== "none") {
      nodes.push(node("box", x + Math.sin(ry) * 0.06, 1.48, z + Math.cos(ry) * 0.06, 0.34, 0.12, 0.34, cloth, ry));
    }
    if (av.pet && av.pet !== "none") {
      nodes.push(node("sphere", x + 0.45, 0.22, z + 0.15, 0.28, 0.22, 0.28, [0.96, 0.64, 0.38], 0));
    }
    nodes.push(node("cyl", x, 0.03, z, 0.5, 0.04, 0.5, [0.15, 0.1, 0.28], 0));
    if (hop) {
      var hi;
      for (hi = 0; hi < nodes.length - 1; hi++) nodes[hi].y += hop;
    }
    return nodes;
  }

  function standTops() {
    return { bed: 0.36, couch: 0.44, table: 0.46, chair: 0.32, petbed: 0.13 };
  }

  var HOUSE = { cols: 4, rows: 3, x0: -3, z0: -2.25, cw: 1.5, cd: 1.5 };

  function cellOf(x, z) {
    var c = Math.floor((x - HOUSE.x0) / HOUSE.cw);
    var r = Math.floor((z - HOUSE.z0) / HOUSE.cd);
    if (c < 0 || r < 0 || c >= HOUSE.cols || r >= HOUSE.rows) return null;
    return { c: c, r: r };
  }

  function cellCenter(c, r) {
    return {
      x: HOUSE.x0 + (c + 0.5) * HOUSE.cw,
      z: HOUSE.z0 + (r + 0.5) * HOUSE.cd
    };
  }

  function furnitureNodes(kind, x, z, rot) {
    var ry = (rot || 0) * Math.PI / 2;
    var nodes = [];
    if (kind === "bed") {
      nodes.push(node("box", x, 0.22, z, 1.15, 0.28, 0.7, [0.98, 0.94, 1], ry));
      nodes.push(node("box", x, 0.42, z - 0.28, 1.15, 0.42, 0.12, [0.49, 0.36, 1], ry));
    } else if (kind === "couch") {
      nodes.push(node("box", x, 0.28, z, 1.2, 0.32, 0.5, [1, 0.54, 0.24], ry));
      nodes.push(node("box", x, 0.5, z - 0.2, 1.2, 0.36, 0.16, [1, 0.7, 0.45], ry));
    } else if (kind === "lamp") {
      nodes.push(node("cyl", x, 0.35, z, 0.08, 0.7, 0.08, [0.14, 0.09, 0.36], 0));
      nodes.push(node("cyl", x, 0.78, z, 0.28, 0.22, 0.28, [1, 0.88, 0.29], 0));
    } else if (kind === "rug") {
      nodes.push(node("cyl", x, 0.04, z, 1.1, 0.06, 0.8, [1, 0.36, 0.56], ry));
    } else if (kind === "plant") {
      nodes.push(node("cyl", x, 0.16, z, 0.22, 0.28, 0.22, [0.72, 0.4, 0.25], 0));
      nodes.push(node("sphere", x, 0.55, z, 0.42, 0.42, 0.42, [0.18, 0.62, 0.34], 0));
    } else if (kind === "window") {
      nodes.push(node("box", x, 1.15, z, 0.7, 0.7, 0.08, [0.7, 0.9, 1], ry));
    } else if (kind === "shelf") {
      nodes.push(node("box", x, 0.7, z, 0.9, 0.9, 0.2, [0.54, 0.35, 0.23], ry));
    } else if (kind === "table") {
      nodes.push(node("box", x, 0.42, z, 0.9, 0.08, 0.55, [0.78, 0.52, 0.26], ry));
      nodes.push(node("box", x, 0.2, z, 0.1, 0.36, 0.1, [0.4, 0.26, 0.16], ry));
    } else if (kind === "chair") {
      nodes.push(node("box", x, 0.28, z, 0.4, 0.08, 0.4, [0.18, 0.49, 0.88], ry));
      nodes.push(node("box", x, 0.55, z - 0.16, 0.4, 0.45, 0.08, [0.18, 0.49, 0.88], ry));
    } else if (kind === "art") {
      nodes.push(node("box", x, 1.05, z, 0.55, 0.45, 0.06, [1, 0.9, 0.4], ry));
    } else if (kind === "flowers") {
      nodes.push(node("cyl", x, 0.16, z, 0.12, 0.28, 0.12, [0.45, 0.75, 1], 0));
      nodes.push(node("sphere", x, 0.42, z, 0.22, 0.22, 0.22, [1, 0.36, 0.56], 0));
    } else if (kind === "petbed") {
      nodes.push(node("cyl", x, 0.08, z, 0.7, 0.1, 0.5, [1, 0.75, 0.9], ry));
    }
    return nodes;
  }

  function houseScene(house, avatars, walker, walking) {
    var cat = root.AUCatalog || {};
    house = house || {};
    var wall = catColor(cat.walls, house.wall, "#ffe0f0");
    var trim = catColor(cat.trims, house.trim, "#7c5cff");
    var nodes = [];
    nodes.push(node("box", 0, -0.04, 0, 6.4, 0.08, 4.8, [0.97, 0.94, 1], 0));
    nodes.push(node("box", 0, 0.22, -2.25, 6.4, 0.44, 0.12, wall, 0));
    nodes.push(node("box", -3.15, 0.22, 0, 0.12, 0.44, 4.6, wall, 0));
    nodes.push(node("box", 3.15, 0.22, 0, 0.12, 0.44, 4.6, wall, 0));
    nodes.push(node("box", 0, 0.55, -1.6, 3.2, 0.12, 1.4, trim, 0));
    if ((house.style || "") === "castle") nodes.push(node("box", 0, 2.7, -2.4, 1.2, 0.5, 0.4, trim, 0));
    if ((house.style || "") === "ship") nodes.push(node("sphere", 0, 2.7, -1.2, 1.2, 0.7, 1.2, [0.75, 0.88, 1], 0));
    var items = house.items || [];
    var i;
    for (i = 0; i < items.length; i++) {
      var spot = cellCenter(items[i].c, items[i].r);
      var bits = furnitureNodes(items[i].kind, spot.x, spot.z, items[i].rot || 0);
      var b;
      for (b = 0; b < bits.length; b++) nodes.push(bits[b]);
    }
    var guests = [];
    var list = house.guests || [];
    for (i = 0; i < list.length; i++) {
      var who = null;
      var a;
      for (a = 0; a < (avatars || []).length; a++) if (avatars[a].id === list[i]) who = avatars[a];
      if (who) guests.push(who);
    }
    var lead = guests[0] || (avatars && avatars[0]) || {};
    var pose = walker || { x: 0, z: 1.3, ry: Math.PI };
    var body = avatarNodes(lead, pose.x, pose.z, pose.ry, pose.y || 0);
    for (i = 0; i < body.length; i++) nodes.push(body[i]);
    for (i = 1; i < guests.length && i < 4; i++) {
      var extra = avatarNodes(guests[i], -2 + i * 1.3, -1.5, 0.2);
      var e;
      for (e = 0; e < extra.length; e++) nodes.push(extra[e]);
    }
    return {
      nodes: nodes,
      target: [0, 0.35, -0.2],
      dist: 4.4,
      yaw: 0.35,
      pitch: 0.95,
      clear: [0.62, 0.78, 1],
      follow: walking ? { x: pose.x, y: 0.9, z: pose.z } : null
    };
  }

  function miniHouse(x, y, z, scale, wall, trim) {
    return [
      node("box", x, y + 0.25 * scale, z, 0.7 * scale, 0.4 * scale, 0.55 * scale, wall, 0),
      node("box", x, y + 0.55 * scale, z, 0.85 * scale, 0.28 * scale, 0.7 * scale, trim, 0)
    ];
  }

  function planetScene(planet, houses, avatars, walking, walker) {
    var cat = root.AUCatalog || {};
    planet = planet || {};
    var biome = cat.byId ? cat.byId(cat.biomes, planet.biome) : null;
    biome = biome || { sky: "#ffd6f2", ground: "#ff7ab8", accent: "#fff1a8" };
    var ground = rgb(biome.ground);
    var sky = rgb(biome.sky);
    var accent = rgb(biome.accent);
    var nodes = [];
    if (!walking) {
      nodes.push(node("sphere", 0, 0.2, 0, 3.2, 3.2, 3.2, ground, 0));
      if (planet.rings) nodes.push(node("cyl", 0, 0.2, 0, 5.2, 0.08, 5.2, accent, 0.4));
      if (planet.glow !== false) nodes.push(node("sphere", 0, 0.2, 0, 3.55, 3.55, 3.55, accent, 0));
      var moons = Math.max(0, Math.min(3, Number(planet.moons) || 0));
      var m;
      for (m = 0; m < moons; m++) {
        nodes.push(node("sphere", -2.4 + m * 2.2, 1.8 - m * 0.3, -1.2, 0.45, 0.45, 0.45, [1, 0.96, 0.82], 0));
      }
      var placed = planet.houses || [];
      var i;
      for (i = 0; i < placed.length; i++) {
        var ang = (Number(placed[i].t) || 0) * Math.PI * 1.2 - 0.4;
        var hx = Math.cos(ang) * 1.7;
        var hz = Math.sin(ang) * 1.7;
        var house = null;
        var h;
        for (h = 0; h < (houses || []).length; h++) if (houses[h].id === placed[i].id) house = houses[h];
        var wall = house ? catColor(cat.walls, house.wall, "#fff6e8") : rgb("#fff6e8");
        var trim = house ? catColor(cat.trims, house.trim, "#7c5cff") : rgb("#7c5cff");
        var bits = miniHouse(hx, 0.9, hz, 1, wall, trim);
        var b;
        for (b = 0; b < bits.length; b++) nodes.push(bits[b]);
      }
      var people = planet.people || [];
      for (i = 0; i < people.length; i++) {
        var who = null;
        var a;
        for (a = 0; a < (avatars || []).length; a++) if (avatars[a].id === people[i].id) who = avatars[a];
        if (!who) continue;
        var pang = (Number(people[i].t) || 0) * Math.PI * 1.2 - 0.2;
        var body = avatarNodes(who, Math.cos(pang) * 1.55, Math.sin(pang) * 1.55, pang);
        var n;
        for (n = 0; n < body.length; n++) {
          body[n].y += 1.55;
          body[n].sx *= 0.55;
          body[n].sy *= 0.55;
          body[n].sz *= 0.55;
          nodes.push(body[n]);
        }
      }
      return { nodes: nodes, target: [0, 0.4, 0], dist: 8, yaw: 0.6, pitch: 0.35, clear: sky, follow: null };
    }
    nodes.push(node("cyl", 0, -0.05, 0, 16, 0.1, 16, ground, 0));
    var pose = walker || { x: 0, z: 3, ry: Math.PI };
    var lead = (avatars && avatars[0]) || {};
    if (planet.people && planet.people[0]) {
      var p;
      for (p = 0; p < (avatars || []).length; p++) if (avatars[p].id === planet.people[0].id) lead = avatars[p];
    }
    var walkBody = avatarNodes(lead, pose.x, pose.z, pose.ry, pose.y || 0);
    var w;
    for (w = 0; w < walkBody.length; w++) nodes.push(walkBody[w]);
    var hs = planet.houses || [];
    var k;
    for (k = 0; k < hs.length; k++) {
      var house2 = null;
      var hi;
      for (hi = 0; hi < (houses || []).length; hi++) if (houses[hi].id === hs[k].id) house2 = houses[hi];
      var wx = ((Number(hs[k].t) || 0) - 0.5) * 8;
      var wz = -2;
      var bits2 = miniHouse(wx, 0, wz, 1.4, house2 ? catColor(cat.walls, house2.wall, "#fff") : rgb("#fff"), house2 ? catColor(cat.trims, house2.trim, "#7c5cff") : rgb("#7c5cff"));
      var bi;
      for (bi = 0; bi < bits2.length; bi++) nodes.push(bits2[bi]);
    }
    return { nodes: nodes, target: [pose.x, 0.8, pose.z], dist: 6.5, yaw: 0.2, pitch: 0.5, clear: sky, follow: { x: pose.x, y: 0.8, z: pose.z } };
  }

  function playNodes(round, avatar) {
    var nodes = [];
    var cat = root.AUCatalog || {};
    var treat = catColor(cat.treats, round.treat, "#ffe14a");
    var kind = round.kind;
    if (kind === "maze") {
      var cols = round.cols || 7;
      var rows = round.rows || 7;
      var size = 1.15;
      var ox = -(cols * size) / 2;
      var oz = -(rows * size) / 2;
      nodes.push(node("box", 0, -0.08, 0, cols * size + 0.4, 0.12, rows * size + 0.4, [0.93, 0.9, 1], 0));
      var r;
      var c;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var cell = round.cells[r * cols + c];
          var x = ox + (c + 0.5) * size;
          var z = oz + (r + 0.5) * size;
          if (cell.walls[0]) nodes.push(node("box", x, 0.35, z - size / 2, size, 0.7, 0.1, [0.35, 0.22, 0.7], 0));
          if (cell.walls[3]) nodes.push(node("box", x - size / 2, 0.35, z, 0.1, 0.7, size, [0.35, 0.22, 0.7], 0));
          if (c === cols - 1 && cell.walls[1]) nodes.push(node("box", x + size / 2, 0.35, z, 0.1, 0.7, size, [0.35, 0.22, 0.7], 0));
          if (r === rows - 1 && cell.walls[2]) nodes.push(node("box", x, 0.35, z + size / 2, size, 0.7, 0.1, [0.35, 0.22, 0.7], 0));
          var id = c + "," + r;
          if (round.gems && round.gems.indexOf(id) !== -1) nodes.push(node("sphere", x, 0.35, z, 0.28, 0.28, 0.28, treat, 0));
          if (round.hazards && round.hazards.indexOf(id) !== -1) nodes.push(node("box", x, 0.25, z, 0.28, 0.4, 0.28, [0.89, 0.23, 0.29], 0));
          if (c === cols - 1 && r === rows - 1) nodes.push(node("box", x, 0.15, z, 0.4, 0.2, 0.4, [1, 0.88, 0.29], 0));
        }
      }
      var px = ox + (round.pc + 0.5) * size;
      var pz = oz + (round.pr + 0.5) * size;
      var body = avatarNodes(avatar, px, pz, 0);
      var i;
      for (i = 0; i < body.length; i++) nodes.push(body[i]);
      return { nodes: nodes, target: [px, 0.6, pz], dist: 7, yaw: 0.7, pitch: 0.9, clear: [0.55, 0.75, 1], follow: { x: px, y: 0.6, z: pz } };
    }
    var body2 = round.body || { x: 40, y: 0, w: 42, h: 56 };
    var vw = round.vw || 480;
    var g = (round.vh || 270) - 26;
    function mx(x) { return (x / vw - 0.5) * 10; }
    function mh(feet) { return Math.max(0, (g - feet) / 42); }
    nodes.push(node("box", 0, -0.08, 0, 9, 0.12, 6, [0.78, 0.86, 1], 0));
    if (kind === "star") {
      var plats = [
        { x: 70, y: g - 92, w: 120 },
        { x: 230, y: g - 140, w: 110 },
        { x: 360, y: g - 84, w: 100 }
      ];
      var p;
      for (p = 0; p < plats.length; p++) {
        nodes.push(node("box", mx(plats[p].x + plats[p].w / 2), mh(plats[p].y) + 0.08, 0, plats[p].w / 70, 0.16, 1.1, [1, 1, 1], 0));
      }
    }
    var items = round.items || [];
    var n;
    for (n = 0; n < items.length; n++) {
      var obj = items[n];
      var color = obj.good ? treat : [0.89, 0.35, 0.25];
      nodes.push(node(obj.good ? "sphere" : "box", mx(obj.x), mh(obj.y) + 0.35, kind === "sky" ? 0.4 : -0.2, 0.38, 0.38, 0.38, color, 0));
    }
    var feet = body2.y + body2.h;
    var ax = mx(body2.x + body2.w / 2);
    var ay = mh(feet);
    var hero = avatarNodes(avatar, 0, 0, 0);
    var h;
    for (h = 0; h < hero.length; h++) {
      hero[h].x += ax;
      hero[h].y += ay + (kind === "star" ? 0 : (round.hop || 0));
      nodes.push(hero[h]);
    }
    return { nodes: nodes, target: [ax, 1.1 + ay, 0.4], dist: 6.2, yaw: 0.2, pitch: 0.72, clear: [0.55, 0.78, 1], follow: { x: ax, y: 1 + ay, z: 0.2 } };
  }

  function blocked(x, z, house) {
    if (x < -2.7 || x > 2.7 || z < -2.05 || z > 2.15) return true;
    var cell = cellOf(x, z);
    if (!cell || !house || !house.items) return false;
    var i;
    for (i = 0; i < house.items.length; i++) {
      var item = house.items[i];
      if (item.kind === "rug" || item.kind === "window" || item.kind === "art") continue;
      if (item.c === cell.c && item.r === cell.r) return true;
    }
    return false;
  }

  var VS = "attribute vec3 aPos;attribute vec3 aNor;uniform mat4 uMvp;uniform mat4 uModel;varying vec3 vNor;void main(){vNor=mat3(uModel)*aNor;gl_Position=uMvp*vec4(aPos,1.0);}";
  var FS = "precision mediump float;varying vec3 vNor;uniform vec3 uColor;uniform vec3 uLight;void main(){float d=abs(dot(normalize(vNor),normalize(uLight)));gl_FragColor=vec4(uColor*(0.62+0.5*d),1.0);}";

  function compile(gl, type, src) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  }

  function loop() {
    var now = root.performance ? root.performance.now() : Date.now();
    var i;
    for (i = 0; i < views.length; i++) views[i].tick(now);
    raf = root.requestAnimationFrame(loop);
  }

  function attach(frame, opts) {
    opts = opts || {};
    var canvas = document.createElement("canvas");
    canvas.className = "au-gl";
    canvas.setAttribute("aria-label", "3D world");
    frame.appendChild(canvas);
    var gl = canvas.getContext("webgl", { antialias: true, alpha: false, preserveDrawingBuffer: true }) || canvas.getContext("experimental-webgl");
    var bar = document.createElement("div");
    bar.className = "au-lookbar";
    function camBtn(label, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "au-btn";
      b.textContent = label;
      b.addEventListener("click", fn);
      bar.appendChild(b);
      return b;
    }
    var joy = null;
    if (opts.walk) {
      joy = document.createElement("div");
      joy.className = "au-joy";
      joy.setAttribute("aria-label", "Move");
      var knob = document.createElement("div");
      knob.className = "au-joy-knob";
      joy.appendChild(knob);
      frame.appendChild(joy);
    }
    var stage = frame.parentNode;
    var host = opts.before && opts.before.parentNode ? opts.before.parentNode : (stage && stage.parentNode);
    var before = opts.before || (stage ? stage.nextSibling : null);
    if (host) host.insertBefore(bar, before);
    else frame.appendChild(bar);

    var view = {
      canvas: canvas,
      bar: bar,
      walker: { x: 0, z: opts.walk ? 1.2 : 0, ry: Math.PI, y: 0, vy: 0, on: true },
      mode: "look",
      walking: !!opts.walk,
      onFloor: null,
      onSpin: null,
      builder: function () { return { nodes: [], target: [0, 0, 0], dist: 6, yaw: 0.4, pitch: 0.4, clear: [0.6, 0.75, 1] }; },
      yaw: 0.4,
      pitch: 0.45,
      dist: 7,
      target: [0, 0.8, 0],
      ready: false,
      last: 0,
      joyVec: { x: 0, y: 0 },
      alive: true
    };
    views.push(view);

    if (!gl) {
      var msg = document.createElement("p");
      msg.className = "au-hint";
      msg.textContent = "3D needs WebGL on this browser.";
      frame.appendChild(msg);
      view.tick = function () {};
      view.setBuilder = function (fn) { view.builder = fn; };
      view.setMode = function (mode) { view.mode = mode; };
      view.jump = function () { if (view.onJump) view.onJump(); };
      view.setWalking = function (on) { view.walking = !!on; };
      view.resize = function () {};
      return view;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    var loc = {
      pos: gl.getAttribLocation(prog, "aPos"),
      nor: gl.getAttribLocation(prog, "aNor"),
      mvp: gl.getUniformLocation(prog, "uMvp"),
      model: gl.getUniformLocation(prog, "uModel"),
      color: gl.getUniformLocation(prog, "uColor"),
      light: gl.getUniformLocation(prog, "uLight")
    };
    var buffers = {};
    function buffer(name, data) {
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      buffers[name] = { buf: buf, count: data.length / 6 };
    }
    buffer("box", boxData());
    buffer("sphere", sphereData());
    buffer("cyl", cylData());
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    var proj = new Float32Array(16);
    var camera = new Float32Array(16);
    var model = new Float32Array(16);
    var mvp = new Float32Array(16);
    var vp = new Float32Array(16);
    var inv = new Float32Array(16);
    var defaults = null;

    function resize() {
      var w = Math.max(2, frame.clientWidth);
      var h = Math.max(2, frame.clientHeight);
      var dpr = Math.min(root.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    view.resize = resize;

    function eye() {
      var cp = Math.cos(view.pitch);
      return [
        view.target[0] + view.dist * cp * Math.sin(view.yaw),
        view.target[1] + view.dist * Math.sin(view.pitch),
        view.target[2] + view.dist * cp * Math.cos(view.yaw)
      ];
    }

    function matrices() {
      var aspect = canvas.width / Math.max(1, canvas.height);
      perspective(proj, 0.9, aspect, 0.08, 80);
      var e = eye();
      lookAt(camera, e[0], e[1], e[2], view.target[0], view.target[1], view.target[2]);
      multiply(vp, proj, camera);
    }

    view.floorAt = function (clientX, clientY) {
      matrices();
      if (!invert(inv, vp)) return null;
      var rect = canvas.getBoundingClientRect();
      var nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      var ny = 1 - ((clientY - rect.top) / rect.height) * 2;
      function un(x, y, z) {
        var wx = inv[0] * x + inv[4] * y + inv[8] * z + inv[12];
        var wy = inv[1] * x + inv[5] * y + inv[9] * z + inv[13];
        var wz = inv[2] * x + inv[6] * y + inv[10] * z + inv[14];
        var ww = inv[3] * x + inv[7] * y + inv[11] * z + inv[15] || 1;
        return [wx / ww, wy / ww, wz / ww];
      }
      var a = un(nx, ny, -1);
      var b = un(nx, ny, 1);
      var dy = b[1] - a[1];
      if (Math.abs(dy) < 0.0001) return null;
      var t = (0 - a[1]) / dy;
      if (t < 0 || t > 1) return null;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t };
    };

    function drawScene(scene) {
      var clear = scene.clear || [0.6, 0.75, 1];
      gl.clearColor(clear[0], clear[1], clear[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      matrices();
      gl.useProgram(prog);
      gl.uniform3f(loc.light, 0.35, 0.85, 0.4);
      var list = scene.nodes || [];
      var i;
      for (i = 0; i < list.length; i++) {
        var item = list[i];
        var mesh = buffers[item.mesh] || buffers.box;
        compose(model, item.x, item.y, item.z, item.ry, item.sx, item.sy, item.sz);
        multiply(mvp, vp, model);
        gl.uniformMatrix4fv(loc.model, false, model);
        gl.uniformMatrix4fv(loc.mvp, false, mvp);
        gl.uniform3fv(loc.color, item.color);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
        gl.enableVertexAttribArray(loc.pos);
        gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(loc.nor);
        gl.vertexAttribPointer(loc.nor, 3, gl.FLOAT, false, 24, 12);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      }
    }

    view.tick = function (now) {
      if (!view.alive || !frame.clientWidth || !frame.offsetParent) return;
      var dt = Math.min(0.05, view.last ? (now - view.last) / 1000 : 0.016);
      view.last = now;
      if (view.walking) {
        var ix = view.joyVec.x + keys.r - keys.l;
        var iz = view.joyVec.y + keys.b - keys.f;
        if (ix || iz) {
          var fx = -Math.sin(view.yaw);
          var fz = -Math.cos(view.yaw);
          var rx = Math.cos(view.yaw);
          var rz = -Math.sin(view.yaw);
          var len = Math.sqrt(ix * ix + iz * iz) || 1;
          ix /= len;
          iz /= len;
          var nx = view.walker.x + (rx * ix + fx * -iz) * 2.4 * dt;
          var nz = view.walker.z + (rz * ix + fz * -iz) * 2.4 * dt;
          if (!opts.block || !opts.block(nx, nz)) {
            view.walker.x = nx;
            view.walker.z = nz;
          }
          view.walker.ry = Math.atan2(rx * ix + fx * -iz, rz * ix + fz * -iz);
        }
        if (view.jumpQueued && view.walker.on) {
          view.walker.vy = 6.4;
          view.walker.on = false;
          if (root.AUStore && root.AUStore.note) root.AUStore.note("jumps");
        }
        view.jumpQueued = false;
        view.walker.vy -= 18 * dt;
        var prevY = view.walker.y;
        var nextY = prevY + view.walker.vy * dt;
        var land = null;
        if (view.walker.vy <= 0 && prevY >= -0.02 && nextY <= 0) land = 0;
        var tops = view.surfaces ? view.surfaces() : [];
        var ti;
        for (ti = 0; ti < tops.length; ti++) {
          var top = tops[ti];
          if (Math.abs(view.walker.x - top.x) > top.hw * 0.5 + 0.2) continue;
          if (Math.abs(view.walker.z - top.z) > top.hd * 0.5 + 0.2) continue;
          if (view.walker.vy <= 0 && prevY >= top.top - 0.08 && nextY <= top.top) {
            if (land == null || top.top > land) land = top.top;
          }
        }
        if (land != null) {
          view.walker.y = land;
          view.walker.vy = 0;
          view.walker.on = true;
        } else {
          view.walker.y = nextY;
          view.walker.on = false;
          if (view.walker.y < 0) {
            view.walker.y = 0;
            view.walker.vy = 0;
            view.walker.on = true;
          }
        }
      }
      var scene = view.builder() || { nodes: [] };
      if (!defaults) {
        defaults = {
          yaw: scene.yaw != null ? scene.yaw : 0.4,
          pitch: scene.pitch != null ? scene.pitch : 0.45,
          dist: scene.dist || 7
        };
        view.yaw = defaults.yaw;
        view.pitch = defaults.pitch;
        view.dist = defaults.dist;
      }
      if (scene.follow && view.mode !== "place") {
        view.target[0] += (scene.follow.x - view.target[0]) * 0.18;
        view.target[1] += ((scene.follow.y == null ? 0.8 : scene.follow.y) - view.target[1]) * 0.18;
        view.target[2] += (scene.follow.z - view.target[2]) * 0.18;
      } else if (scene.target && !view.moved) {
        view.target[0] = scene.target[0];
        view.target[1] = scene.target[1];
        view.target[2] = scene.target[2];
      }
      if (canvas.width !== Math.round(frame.clientWidth * Math.min(root.devicePixelRatio || 1, 1.5))) resize();
      drawScene(scene);
    };

    view.setBuilder = function (fn) {
      view.builder = fn;
    };
    view.setMode = function (mode) { view.mode = mode; };
    view.reset = function () {
      if (!defaults) return;
      view.yaw = defaults.yaw;
      view.pitch = defaults.pitch;
      view.dist = defaults.dist;
      view.moved = false;
    };

    camBtn("Left", function () { view.yaw -= 0.4; view.moved = true; });
    camBtn("Right", function () { view.yaw += 0.4; view.moved = true; });
    camBtn("In", function () { view.dist = Math.max(2.2, view.dist * 0.82); });
    camBtn("Out", function () { view.dist = Math.min(18, view.dist * 1.18); });
    camBtn("Reset", function () { view.reset(); });
    if (opts.spin) {
      camBtn("Spin", function () { if (view.onSpin) view.onSpin(); });
    }
    var jumpBtn = document.createElement("button");
    jumpBtn.type = "button";
    jumpBtn.className = "au-btn au-jumpbar";
    jumpBtn.textContent = "SPACE / JUMP";
    jumpBtn.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      view.jump();
    });
    bar.appendChild(jumpBtn);
    if (!opts.alwaysJump) jumpBtn.hidden = !view.walking;
    view.jumpBtn = jumpBtn;
    view.jump = function () {
      if (view.onJump) view.onJump();
      if (!view.walking) return;
      view.jumpQueued = true;
    };
    view.setWalking = function (on) {
      view.walking = !!on;
      if (joy) joy.hidden = !on;
      if (jumpBtn && !opts.alwaysJump) jumpBtn.hidden = !on;
    };

    var pointers = {};
    var orbit = null;
    canvas.addEventListener("pointerdown", function (event) {
      pointers[event.pointerId] = { x: event.clientX, y: event.clientY };
      if (event.button && event.button !== 0) return;
      canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
      var ids = Object.keys(pointers);
      if (ids.length === 1 && view.mode !== "place") {
        orbit = { x: event.clientX, y: event.clientY, yaw: view.yaw, pitch: view.pitch };
      }
      if (view.mode === "place" && view.onFloor) {
        var hit = view.floorAt(event.clientX, event.clientY);
        view.onFloor(hit, "down", event);
      }
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!pointers[event.pointerId]) return;
      pointers[event.pointerId] = { x: event.clientX, y: event.clientY };
      var ids = Object.keys(pointers);
      if (ids.length >= 2) {
        var a = pointers[ids[0]];
        var b = pointers[ids[1]];
        var dist = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
        if (!view.pinch) view.pinch = { dist: dist, cam: view.dist };
        view.dist = Math.max(2.2, Math.min(18, view.pinch.cam * (view.pinch.dist / Math.max(8, dist))));
        return;
      }
      if (orbit && view.mode !== "place") {
        view.yaw = orbit.yaw - (event.clientX - orbit.x) * 0.01;
        view.pitch = Math.max(-0.2, Math.min(1.15, orbit.pitch + (event.clientY - orbit.y) * 0.008));
        view.moved = true;
      } else if (view.mode === "place" && view.onFloor) {
        view.onFloor(view.floorAt(event.clientX, event.clientY), "move", event);
      }
    });
    function endPointer(event) {
      if (view.mode === "place" && view.onFloor && Object.keys(pointers).length === 1) {
        view.onFloor(view.floorAt(event.clientX, event.clientY), "up", event);
      }
      delete pointers[event.pointerId];
      if (Object.keys(pointers).length < 2) view.pinch = null;
      if (!Object.keys(pointers).length) orbit = null;
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", endPointer);

    if (joy) {
      var knob = joy.querySelector(".au-joy-knob");
      function setJoy(event) {
        var rect = joy.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var dx = event.clientX - cx;
        var dy = event.clientY - cy;
        var max = rect.width * 0.34;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var clamp = Math.min(max, len);
        dx = dx / len * clamp;
        dy = dy / len * clamp;
        knob.style.left = (rect.width / 2 + dx - 18) + "px";
        knob.style.top = (rect.height / 2 + dy - 18) + "px";
        view.joyVec.x = dx / max;
        view.joyVec.y = dy / max;
      }
      function clearJoy() {
        view.joyVec.x = 0;
        view.joyVec.y = 0;
        knob.style.left = "";
        knob.style.top = "";
      }
      joy.addEventListener("pointerdown", function (event) {
        event.preventDefault();
        event.stopPropagation();
        joy.setPointerCapture && joy.setPointerCapture(event.pointerId);
        setJoy(event);
      });
      joy.addEventListener("pointermove", function (event) {
        if (event.pressure === 0 && event.buttons === 0) return;
        setJoy(event);
      });
      joy.addEventListener("pointerup", clearJoy);
      joy.addEventListener("pointercancel", clearJoy);
    }

    resize();
    return view;
  }

  root.addEventListener("keydown", function (event) {
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    var map = { ArrowUp: "f", KeyW: "f", w: "f", W: "f", ArrowDown: "b", KeyS: "b", s: "b", S: "b", ArrowLeft: "l", KeyA: "l", a: "l", A: "l", ArrowRight: "r", KeyD: "r", d: "r", D: "r" };
    var which = map[event.key] || map[event.code];
    if (event.key === " " || event.code === "Space") {
      var jumping = false;
      var j;
      for (j = 0; j < views.length; j++) {
        var candidate = views[j];
        if (!candidate.alive || !candidate.canvas.offsetParent) continue;
        if (!candidate.walking && !candidate.onJump) continue;
        event.preventDefault();
        candidate.jump();
        jumping = true;
      }
      if (jumping) return;
    }
    if (!which) return;
    var walking = false;
    var i;
    for (i = 0; i < views.length; i++) if (views[i].walking && views[i].alive && views[i].canvas.offsetParent) walking = true;
    if (!walking) return;
    event.preventDefault();
    keys[which] = 1;
  });
  root.addEventListener("keyup", function (event) {
    var map = { ArrowUp: "f", KeyW: "f", w: "f", W: "f", ArrowDown: "b", KeyS: "b", s: "b", S: "b", ArrowLeft: "l", KeyA: "l", a: "l", A: "l", ArrowRight: "r", KeyD: "r", d: "r", D: "r" };
    var which = map[event.key] || map[event.code];
    if (which) keys[which] = 0;
  });

  if (root.requestAnimationFrame) raf = root.requestAnimationFrame(loop);

  root.AU3D = {
    attach: attach,
    avatarNodes: avatarNodes,
    houseScene: houseScene,
    planetScene: planetScene,
    playNodes: playNodes,
    cellOf: cellOf,
    cellCenter: cellCenter,
    blocked: blocked,
    HOUSE: HOUSE
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AU3D;
})(typeof window !== "undefined" ? window : this);
