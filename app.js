const scanButton = document.querySelector("#scan");
const writeButton = document.querySelector("#write");
const contentInput = document.querySelector("#nfc-content");
const status = document.querySelector("#status");

function setStatus(message) {
  status.textContent = message;
}

function isSecureContext() {
  return window.isSecureContext;
}

function decodeUrlRecord(data) {
  const prefixes = [
    "",
    "http://www.",
    "https://www.",
    "http://",
    "https://",
    "tel:",
    "mailto:",
  ];
  const bytes = new Uint8Array(data);
  const prefix = prefixes[bytes[0]] ?? "";
  return prefix + new TextDecoder().decode(bytes.subarray(1));
}

if (!("NDEFReader" in window)) {
  setStatus("এই ব্রাউজারে NFC সাপোর্ট নেই। Android Chrome ব্যবহার করুন; iPhone-এর ওয়েব ব্রাউজারে সাধারণত NFC Web API নেই।");
  scanButton.disabled = true;
  writeButton.disabled = true;
}

scanButton.addEventListener("click", async () => {
  if (!isSecureContext()) {
    setStatus("NFC ব্যবহার করতে HTTPS প্রয়োজন।");
    return;
  }

  try {
    const reader = new NDEFReader();
    await reader.scan();
    setStatus("NFC ট্যাগ ধরুন...");

    reader.onreading = ({ message }) => {
      const records = [];
      for (const record of message.records) {
        if (record.recordType === "text") {
          const decoder = new TextDecoder(record.encoding || "utf-8");
          records.push(decoder.decode(record.data));
        } else if (record.recordType === "url") {
          records.push(decodeUrlRecord(record.data));
        } else {
          records.push(record.recordType);
        }
      }
      setStatus(records.length ? `ট্যাগ থেকে পাওয়া গেছে: ${records.join(", ")}` : "ট্যাগে readable তথ্য নেই।");
    };
  } catch (error) {
    setStatus(`পড়তে ব্যর্থ: ${error.message}`);
  }
});

writeButton.addEventListener("click", async () => {
  if (!isSecureContext()) {
    setStatus("NFC ব্যবহার করতে HTTPS প্রয়োজন।");
    return;
  }

  const value = contentInput.value.trim();
  if (!value) {
    setStatus("লিখার জন্য তথ্য দিন।");
    return;
  }

  try {
    const writer = new NDEFReader();
    await writer.write({
      records: [{ recordType: "url", data: value }],
    });
    setStatus("ট্যাগ লিখতে প্রস্তুত। এখন NFC ট্যাগটি ফোনের কাছে ধরুন।");
  } catch (error) {
    setStatus(`লিখতে ব্যর্থ: ${error.message}`);
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      setStatus(`অফলাইন ইনস্টল চালু করা যায়নি: ${error.message}`);
    });
  });
}
