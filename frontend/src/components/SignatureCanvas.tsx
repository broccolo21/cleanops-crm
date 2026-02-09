import { useRef, useCallback } from "react";
import ReactSignatureCanvas from "react-signature-canvas";

interface Props {
  onSave: (blob: Blob) => void;
}

export function SignatureCanvas({ onSave }: Props) {
  const sigRef = useRef<ReactSignatureCanvas>(null);

  const handleClear = () => {
    sigRef.current?.clear();
  };

  const handleSave = useCallback(() => {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    const canvas = sigRef.current.getCanvas();
    canvas.toBlob((blob) => {
      if (blob) onSave(blob);
    }, "image/png");
  }, [onSave]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Client Signature
      </label>
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-1 bg-white">
        <ReactSignatureCanvas
          ref={sigRef}
          penColor="black"
          canvasProps={{
            width: 500,
            height: 200,
            className: "w-full",
          }}
        />
      </div>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={handleClear}
          className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="px-3 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700"
        >
          Confirm Signature
        </button>
      </div>
    </div>
  );
}
