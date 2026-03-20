(() => {
  const canvas = document.getElementById('mainCanvas');
  const ctx    = canvas.getContext('2d');

  const CW     = 1080;
  const CH     = 1920;
  const SEAM_Y = 1540;   // Section 1 (image): 0–1540 | Section 2 (blue box): 1540–1920

  const STAMP_R      = 160;
  const STAMP_BORDER = 16;
  const STAMP_CX     = CW - STAMP_R - 60;
  const STAMP_CY     = SEAM_Y;   // sits on the seam between the two sections

  let bgImage    = null;
  let stampImage = null;
  let captionText = '';
  let fontSize    = 54;
  let stripColor  = '#1D4ED8';

  // ── DOM refs ──────────────────────────────────────────────────────
  const bgInput          = document.getElementById('bgInput');
  const stampInput       = document.getElementById('stampInput');
  const bgUploadArea     = document.getElementById('bgUploadArea');
  const stampUploadArea  = document.getElementById('stampUploadArea');
  const bgPlaceholder    = document.getElementById('bgPlaceholder');
  const stampPlaceholder = document.getElementById('stampPlaceholder');
  const bgThumb          = document.getElementById('bgThumb');
  const stampThumb       = document.getElementById('stampThumb');
  const captionInput     = document.getElementById('captionInput');
  const fontSizeInput    = document.getElementById('fontSizeInput');
  const fontSizeValue    = document.getElementById('fontSizeValue');
  const stripColorInput  = document.getElementById('stripColorInput');
  const downloadBtn      = document.getElementById('downloadBtn');

  // ── Static overlay PNG (top-center) ──────────────────────────────
  const overlayImg  = new Image();
  let   overlayReady = false;
  overlayImg.onload  = () => { overlayReady = true; render(); };
  overlayImg.src     = 'unnamed (1).png';

  // ── Helpers ───────────────────────────────────────────────────────
  function loadImageFromFile(file, cb) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => cb(img);
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // Draw image cover-fitted inside a rect (dx,dy,dw,dh)
  function drawCover(img, dx, dy, dw, dh) {
    const srcR = img.width / img.height;
    const dstR = dw / dh;
    let sx, sy, sw, sh;
    if (srcR > dstR) {
      sh = img.height; sw = sh * dstR;
      sx = (img.width - sw) / 2; sy = 0;
    } else {
      sw = img.width; sh = sw / dstR;
      sx = 0; sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  // ── Upload binding ────────────────────────────────────────────────
  function bindUpload(area, input, placeholder, thumb, onLoad) {
    area.addEventListener('click', () => input.click());
    area.addEventListener('dragover',  (e) => { e.preventDefault(); area.style.borderColor = '#1D4ED8'; });
    area.addEventListener('dragleave', ()  => (area.style.borderColor = ''));
    area.addEventListener('drop', (e) => {
      e.preventDefault(); area.style.borderColor = '';
      const f = e.dataTransfer.files[0];
      if (f && f.type.startsWith('image/')) handleFile(f);
    });
    input.addEventListener('change', () => { if (input.files[0]) handleFile(input.files[0]); });

    function handleFile(file) {
      thumb.src = URL.createObjectURL(file);
      placeholder.hidden = true;
      thumb.hidden = false;
      loadImageFromFile(file, (img) => { onLoad(img); render(); });
    }
  }

  bindUpload(bgUploadArea,    bgInput,    bgPlaceholder,    bgThumb,    (img) => { bgImage    = img; });
  bindUpload(stampUploadArea, stampInput, stampPlaceholder, stampThumb, (img) => { stampImage = img; });

  captionInput.addEventListener('input',  () => { captionText = captionInput.value; render(); });
  fontSizeInput.addEventListener('input', () => { fontSize = +fontSizeInput.value; fontSizeValue.textContent = fontSize; render(); });
  stripColorInput.addEventListener('input', () => { stripColor = stripColorInput.value; render(); });

  // ── RENDER ────────────────────────────────────────────────────────
  function render() {
    ctx.clearRect(0, 0, CW, CH);

    // ── SECTION 1: Image area (top) ──────────────────────────────
    if (bgImage) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, CW, SEAM_Y);
      ctx.clip();
      drawCover(bgImage, 0, 0, CW, SEAM_Y);
      ctx.restore();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, CW, SEAM_Y);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.font = '40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Upload background photo', CW / 2, SEAM_Y / 2);
    }

    // Static overlay PNG — top center of Section 1
    if (overlayReady) {
      const OW = 500;
      const OH = Math.round(OW * overlayImg.naturalHeight / overlayImg.naturalWidth);
      ctx.drawImage(overlayImg, (CW - OW) / 2, 60, OW, OH);
    }

    // ── SECTION 2: Blue box (bottom) ─────────────────────────────
    ctx.fillStyle = stripColor;
    ctx.fillRect(0, SEAM_Y, CW, CH - SEAM_Y);

    // Caption text inside blue box
    if (captionText) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 ${fontSize}px -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // leave right side clear of stamp
      const textRight = STAMP_CX - STAMP_R - 30;
      ctx.beginPath();
      ctx.rect(40, SEAM_Y, textRight - 40, CH - SEAM_Y);
      ctx.clip();
      ctx.fillText(captionText, 40 + (textRight - 40) / 2, SEAM_Y + (CH - SEAM_Y) / 2);
      ctx.restore();
    }

    // ── STAMP: sits on the seam, drawn last (on top of both sections)
    if (stampImage) {
      // White ring with shadow
      ctx.save();
      ctx.shadowColor   = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur    = 30;
      ctx.shadowOffsetY = 6;
      ctx.beginPath();
      ctx.arc(STAMP_CX, STAMP_CY, STAMP_R + STAMP_BORDER, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // Stamp photo clipped to circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(STAMP_CX, STAMP_CY, STAMP_R, 0, Math.PI * 2);
      ctx.clip();
      drawCover(stampImage, STAMP_CX - STAMP_R, STAMP_CY - STAMP_R, STAMP_R * 2, STAMP_R * 2);
      ctx.restore();
    } else {
      // Placeholder ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(STAMP_CX, STAMP_CY, STAMP_R + STAMP_BORDER, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = STAMP_BORDER;
      ctx.stroke();
      ctx.restore();
    }
  }

  // ── Download ──────────────────────────────────────────────────────
  downloadBtn.addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = 'generated.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
  });

  render();
})();
