import React, { useRef, useState } from 'react';
import { Card } from './Card';
import type { TaskCategory, UploadedAssignmentFile } from '../types';

interface AssignmentSetupCardProps {
  taskTitle: string;
  taskCategory: TaskCategory;
  assignmentFile: UploadedAssignmentFile | null;
  onTaskTitleChange: (value: string) => void;
  onTaskCategoryChange: (category: TaskCategory) => void;
  onFileChange: (file: UploadedAssignmentFile | null) => void;
}

const TASK_CATEGORY_OPTIONS: {
  id: TaskCategory;
  label: string;
  hint: string;
  activeClass: string;
  badgeClass: string;
}[] = [
  {
    id: 'analytical',
    label: 'Analytical',
    hint: 'Math, coding, logic',
    activeClass: 'bg-[#EBF3F7] border-[#B8D4E3] text-[#3B6E8C]',
    badgeClass: 'bg-[#3B6E8C]',
  },
  {
    id: 'reading',
    label: 'Reading',
    hint: 'Chapters, papers',
    activeClass: 'bg-[#EDF5EF] border-[#B7D6C0] text-[#4A7C59]',
    badgeClass: 'bg-[#4A7C59]',
  },
  {
    id: 'creative',
    label: 'Creative',
    hint: 'Essays, design',
    activeClass: 'bg-[#FCF4E8] border-[#E8CFA8] text-[#B46528]',
    badgeClass: 'bg-[#D97736]',
  },
  {
    id: 'administrative',
    label: 'Organizing',
    hint: 'Planning, review',
    activeClass: 'bg-[#EFE8D8] border-[#D6C7B2] text-[#2C241E]',
    badgeClass: 'bg-[#6B5B4E]',
  },
];

const MAX_PDF_BYTES = 25 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function cleanFileNameToTitle(fileName: string): string {
  return fileName
    .replace(/\.pdf$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const AssignmentSetupCard: React.FC<AssignmentSetupCardProps> = ({
  taskTitle,
  taskCategory,
  assignmentFile,
  onTaskTitleChange,
  onTaskCategoryChange,
  onFileChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleSelectedFile = (file: File | undefined) => {
    if (!file) return;
    setFileError(null);

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      setFileError('Please choose a PDF document (.pdf) for your assignment.');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setFileError('This PDF is larger than 25 MB. Try a smaller excerpt.');
      return;
    }

    onFileChange({
      file,
      name: file.name,
      sizeBytes: file.size,
      lastModified: file.lastModified,
    });

    if (!taskTitle.trim()) {
      onTaskTitleChange(cleanFileNameToTitle(file.name));
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleSelectedFile(event.dataTransfer.files?.[0]);
  };

  return (
    <Card
      compact
      stepBadge="01 · Assignment & PDF"
      title="What are you working on?"
      description="Name your task or drop in a PDF syllabus or worksheet."
      className="h-full flex flex-col justify-between"
    >
      <div className="space-y-4">
        {/* Assignment Title Input */}
        <div>
          <label
            htmlFor="assignment-title"
            className="block text-xs font-semibold text-[#2C241E] mb-1.5"
          >
            Assignment or Study Goal
          </label>
          <input
            id="assignment-title"
            type="text"
            value={taskTitle}
            onChange={(e) => onTaskTitleChange(e.target.value)}
            placeholder="e.g., Linear Algebra Problem Set 4..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F9F5EB] border-[1.5px] border-[#D6C7B2] text-sm text-[#2C241E] placeholder:text-[#6B5B4E]/65 focus:outline-none focus:border-[#4A7C59] focus:bg-[#FFFDF8] focus:ring-2 focus:ring-[#4A7C59]/20 transition-colors"
          />
        </div>

        {/* Cognitive Category Pills */}
        <div>
          <span className="block text-xs font-semibold text-[#2C241E] mb-1.5">
            Study Mode
          </span>
          <div className="grid grid-cols-2 gap-2">
            {TASK_CATEGORY_OPTIONS.map((option) => {
              const selected = taskCategory === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onTaskCategoryChange(option.id)}
                  aria-pressed={selected}
                  className={`text-left px-3 py-2 rounded-xl border-[1.5px] transition-all duration-150 cursor-pointer ${
                    selected
                      ? `${option.activeClass} shadow-xs`
                      : 'bg-[#F9F5EB]/70 border-[#D6C7B2]/80 text-[#6B5B4E] hover:bg-[#FFFDF8] hover:border-[#D6C7B2]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        selected ? option.badgeClass : 'bg-[#D6C7B2]'
                      }`}
                    />
                    <span className="text-xs font-semibold">{option.label}</span>
                  </div>
                  <p className="text-[11px] mt-0.5 opacity-85 truncate">
                    {option.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact PDF Upload Dropzone */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-semibold text-[#2C241E]">
              Upload Assignment PDF{' '}
              <span className="font-normal text-[#6B5B4E]">(Optional)</span>
            </span>
            <span className="text-[10px] font-mono text-[#6B5B4E]">
              PDF · max 25 MB
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              handleSelectedFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {!assignmentFile ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-2xl border-[1.5px] border-dashed px-4 py-5 flex items-center gap-3.5 transition-all duration-200 cursor-pointer ${
                isDragging
                  ? 'bg-[#EDF5EF] border-[#4A7C59]'
                  : 'bg-[#F9F5EB]/70 border-[#D6C7B2] hover:bg-[#EDF5EF]/50 hover:border-[#4A7C59]/70'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#FFFDF8] border border-[#D6C7B2] flex items-center justify-center text-[#4A7C59] shrink-0">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M7 3.5H14L18.5 8V19.5C18.5 20.1 18 20.5 17.5 20.5H7C6.4 20.5 6 20.1 6 19.5V4.5C6 3.9 6.4 3.5 7 3.5Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M14 3.5V8H18.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M12 16V11M12 11L9.8 13.2M12 11L14.2 13.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#2C241E]">
                  Drop PDF here, or{' '}
                  <span className="text-[#4A7C59] underline underline-offset-2">
                    browse files
                  </span>
                </p>
                <p className="text-[11px] text-[#6B5B4E] mt-0.5 leading-snug">
                  Staged locally—ready to auto-classify once the PDF API is
                  connected.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#EDF5EF]/75 border-[1.5px] border-[#B7D6C0] px-3.5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#FFFDF8] border border-[#B7D6C0] flex items-center justify-center text-[#4A7C59] shrink-0">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 3.5H14L18.5 8V19.5C18.5 20.1 18 20.5 17.5 20.5H7C6.4 20.5 6 20.1 6 19.5V4.5C6 3.9 6.4 3.5 7 3.5Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14 3.5V8H18.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2C241E] truncate">
                    {assignmentFile.name}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-[#4A7C59]">
                    {formatFileSize(assignmentFile.sizeBytes)} · Staged locally
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#4A7C59] bg-[#FFFDF8] border border-[#B7D6C0] hover:bg-[#EDF5EF] transition-colors cursor-pointer"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFileChange(null);
                    setFileError(null);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#C85A53] bg-[#FDF0EF] border border-[#EBC2BF] hover:bg-[#F9E3E1] transition-colors cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          )}

          {fileError && (
            <div className="mt-2 px-3 py-2 rounded-xl bg-[#FDF0EF] border border-[#EBC2BF] text-[11px] text-[#C85A53] font-medium">
              {fileError}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
