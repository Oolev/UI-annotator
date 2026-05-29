chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "start-region-capture") {
    startRegionSelection();
  }
});

function startRegionSelection() {
  let startX;
  let startY;

  const overlay = document.createElement("div");

  overlay.style.position = "fixed";
  overlay.style.left = "0";
  overlay.style.top = "0";
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.background = "rgba(0,0,0,0.2)";
  overlay.style.cursor = "crosshair";
  overlay.style.zIndex = "999999";

  document.body.appendChild(overlay);

  const selectionBox = document.createElement("div");

  selectionBox.style.position = "fixed";
  selectionBox.style.border = "2px dashed red";
  selectionBox.style.background = "rgba(255,0,0,0.1)";

  overlay.appendChild(selectionBox);

  overlay.addEventListener("mousedown", (e) => {
    startX = e.clientX;
    startY = e.clientY;

    selectionBox.style.left = startX + "px";
    selectionBox.style.top = startY + "px";

    function onMouseMove(e) {
      const width = e.clientX - startX;
      const height = e.clientY - startY;

      selectionBox.style.width = Math.abs(width) + "px";
      selectionBox.style.height = Math.abs(height) + "px";

      selectionBox.style.left = (width < 0 ? e.clientX : startX) + "px";

      selectionBox.style.top = (height < 0 ? e.clientY : startY) + "px";
    }

    function onMouseUp(e) {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);

      const rect = selectionBox.getBoundingClientRect();

      overlay.remove();

      captureRegion(rect);
    }

    document.addEventListener("mousemove", onMouseMove);

    document.addEventListener("mouseup", onMouseUp);
  });
}

function captureRegion(rect) {
  chrome.runtime.sendMessage(
    {
      action: "capture-visible-tab",
    },

    (response) => {
      const img = new Image();

      img.src = response.screenshot;

      img.onload = () => {
        // =========================
        // CREATE CROPPED SCREENSHOT
        // =========================

        const canvas = document.createElement("canvas");

        canvas.width = rect.width;
        canvas.height = rect.height;

        const ctx = canvas.getContext("2d");

        ctx.drawImage(
          img,
          rect.left,
          rect.top,
          rect.width,
          rect.height,
          0,
          0,
          rect.width,
          rect.height,
        );

        const screenshotData = canvas.toDataURL("image/png");

        // =========================
        // CREATE FLOATING PANEL
        // =========================

        const panel = document.createElement("div");

        panel.style.position = "fixed";
        panel.style.left = rect.left + "px";
        panel.style.top = rect.bottom + 10 + "px";

        panel.style.width = rect.width + "px";

        panel.style.background = "white";
        panel.style.border = "2px solid #333";
        panel.style.borderRadius = "10px";

        panel.style.padding = "12px";

        panel.style.boxShadow = "0 4px 20px rgba(0,0,0,0.3)";

        panel.style.zIndex = "999999";

        // =========================
        // SCREENSHOT PREVIEW
        // =========================

        const preview = document.createElement("img");

        preview.src = screenshotData;

        preview.style.width = "100%";

        preview.style.borderRadius = "6px";

        panel.appendChild(preview);

        // =========================
        // TEXTAREA
        // =========================

        const textarea = document.createElement("textarea");

        textarea.placeholder = "Enter bug description...";

        textarea.style.width = "100%";
        textarea.style.height = "120px";

        textarea.style.marginTop = "10px";

        textarea.style.padding = "10px";

        textarea.style.fontSize = "14px";

        textarea.style.borderRadius = "6px";

        textarea.style.border = "1px solid #ccc";

        textarea.style.resize = "vertical";

        panel.appendChild(textarea);

        // =========================
        // SAVE BUTTON
        // =========================

        const saveButton = document.createElement("button");

        saveButton.innerText = "Save Report";

        saveButton.style.marginTop = "10px";

        saveButton.style.width = "100%";

        saveButton.style.padding = "12px";

        saveButton.style.border = "none";

        saveButton.style.borderRadius = "6px";

        saveButton.style.background = "#111";

        saveButton.style.color = "white";

        saveButton.style.cursor = "pointer";

        panel.appendChild(saveButton);

        // =========================
        // APPEND PANEL
        // =========================

        document.body.appendChild(panel);

        // =========================
        // SAVE BUTTON LOGIC
        // =========================

        saveButton.addEventListener("click", () => {
          // =========================
          // CREATE FILE NAMES
          // =========================

          const timestamp = Date.now();

          const imageFileName = `report-${timestamp}.png`;

          // =========================
          // DOWNLOAD IMAGE
          // =========================

          const imageLink = document.createElement("a");

          imageLink.href = screenshotData;

          imageLink.download = imageFileName;

          imageLink.click();

          // =========================
          // CREATE EXCEL DATA
          // =========================

          const reportData = [
            {
              Screenshot: imageFileName,

              Annotation: textarea.value || "No annotation",

              Timestamp: new Date().toLocaleString(),

              Page: window.location.href,
            },
          ];

          // =========================
          // CREATE WORKSHEET
          // =========================

          const worksheet = XLSX.utils.json_to_sheet(reportData);

          const workbook = XLSX.utils.book_new();

          XLSX.utils.book_append_sheet(workbook, worksheet, "Bug Reports");

          // =========================
          // EXPORT XLSX
          // =========================

          XLSX.writeFile(workbook, `bug-report-${timestamp}.xlsx`);

          // =========================
          // REMOVE PANEL
          // =========================

          panel.remove();
        });
      };
    },
  );
}
