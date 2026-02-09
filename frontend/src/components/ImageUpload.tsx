import { useCallback, useState } from "react";

interface Props {
  label: string;
  maxFiles?: number;
  accept?: string;
  onFiles: (files: File[]) => void;
}

export function ImageUpload({
  label,
  maxFiles = 2,
  accept = "image/*",
  onFiles,
}: Props) {
  const [previews, setPreviews] = useState<string[]>([]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []).slice(0, maxFiles);
      onFiles(files);
      const urls = files.map((f) => URL.createObjectURL(f));
      setPreviews((prev) => {
        prev.forEach((u) => URL.revokeObjectURL(u));
        return urls;
      });
    },
    [maxFiles, onFiles]
  );

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <input
        type="file"
        accept={accept}
        multiple={maxFiles > 1}
        onChange={handleChange}
        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
      />
      {previews.length > 0 && (
        <div className="mt-2 flex gap-2">
          {previews.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`Preview ${i + 1}`}
              className="w-24 h-24 object-cover rounded border"
            />
          ))}
        </div>
      )}
    </div>
  );
}
