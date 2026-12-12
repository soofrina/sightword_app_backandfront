import { useState, useEffect, useRef } from "react";
import PopUpModal from "../popup-model";
import FileDndArea from "../file-dnd-area/FileDndArea";
import ValidationProgress from "./ValidationProgress";
import ProcessCsv from "./ProcessCsv";
import Typography from "@mui/material/Typography";

import {
  BulkCsvRow,
  describeUploadError,
} from "@base/utility/bulkImportCsv";
import { createStudents } from "@base/api/students";
import { createTeachers } from "@base/api/teachers";
import { createAdmins } from "@base/api/admins";

import SvgIcon from "@mui/material/SvgIcon";
import { ReactComponent as FileImportIcon } from "assets/FileImport.svg";
import { ReactComponent as FileImportedIcon } from "assets/ValidationPass.svg";

export enum ImportTarget {
  STUDENT,
  TEACHER,
}

type UploadState = "idle" | "uploading" | "done" | "error";

interface BulkImportPopUpProps {
  open: boolean;
  onClose: () => void;
  importTarget: ImportTarget;
}

/**
 * The process of **Bulk Import** is as follows:
 * 1. User selects a CSV file for upload by dragging or selecting through the popup
 * 2. CSV is validated upon file selection
 * 3. CSV is processed to extract data for uploading
 * 4. Request is sent with the extracted data
 * 5. The popup shows how many were added, or the server's reasons if it refused
 */
const BulkImportPopUp = ({
  open,
  onClose,
  importTarget,
}: BulkImportPopUpProps) => {
  const [fileChosen, setFileChosen] = useState<File>();

  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [validationSuccess, setValidationSuccess] = useState<boolean>(false);
  const [createData, setCreateData] = useState<BulkCsvRow[]>([]);
  const [createLines, setCreateLines] = useState<number[]>([]);

  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadMessage, setUploadMessage] = useState<string>("");
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  // Bumped on every reset so a reply that arrives after a cancel is ignored
  const uploadToken = useRef<number>(0);

  const handleProcessed = (rows: BulkCsvRow[], lines: number[]) => {
    setCreateLines(lines);
    setCreateData(rows);
  };

  const resetStates = () => {
    uploadToken.current += 1;
    setFileChosen(undefined);
    setIsValidating(false);
    setValidationSuccess(false);
    setCreateData([]);
    setCreateLines([]);
    setUploadState("idle");
    setUploadMessage("");
    setUploadErrors([]);
  };

  // Cancels current uploading
  const handleCancelUpload = () => {
    resetStates();
  };

  // Reset states if modal is closed by user interactions
  const onCloseBulkImport = () => {
    resetStates();
    onClose();
  };

  // start validation after file selection
  useEffect(() => {
    if (fileChosen === undefined) return;

    setIsValidating(true);
  }, [fileChosen]);

  // send the rows to the server once the CSV has been processed
  useEffect(() => {
    if (createData.length === 0) return;

    const token = uploadToken.current;
    const rows = createData;
    const lines = createLines;
    const isCurrent = () => token === uploadToken.current;

    const upload = async () => {
      setUploadState("uploading");
      try {
        if (importTarget === ImportTarget.STUDENT) {
          await createStudents(
            rows.map((row) => ({
              name: row["name"],
              email: row["email"],
              // eslint-disable-next-line camelcase
              student_id: row["student_id"],
              comment: "",
            })),
          );
          if (!isCurrent()) return;
          setUploadMessage(
            `Added ${rows.length} student${rows.length === 1 ? "" : "s"}.`,
          );
        } else {
          await createTeachers(
            rows.map((row) => ({
              name: row["name"],
              email: row["email"],
              // eslint-disable-next-line camelcase
              staff_id: row["staff_id"],
            })),
          );
          if (!isCurrent()) return;

          const adminRows = rows
            .map((row, index) => ({ row, line: lines[index] }))
            .filter(({ row }) => row["role"] === "admin");

          if (adminRows.length > 0) {
            try {
              await createAdmins(
                adminRows.map(({ row }) => ({ email: row["email"] })),
              );
            } catch (error) {
              if (!isCurrent()) return;
              setUploadErrors([
                `The ${rows.length} teachers were added, but they couldn't all be made admins:`,
                ...describeUploadError(
                  error,
                  adminRows.map(({ line }) => line),
                ),
              ]);
              setUploadState("error");
              return;
            }
          }
          if (!isCurrent()) return;
          const adminNote =
            adminRows.length > 0
              ? `, ${adminRows.length} of them as admin${
                  adminRows.length === 1 ? "" : "s"
                }`
              : "";
          setUploadMessage(
            `Added ${rows.length} teacher${
              rows.length === 1 ? "" : "s"
            }${adminNote}.`,
          );
        }
        setUploadState("done");
      } catch (error) {
        if (!isCurrent()) return;
        setUploadErrors([
          "Nothing was added. Fix these rows and upload the file again:",
          ...describeUploadError(error, lines),
        ]);
        setUploadState("error");
      }
    };

    upload();
  }, [createData]);

  return (
    <>
      <PopUpModal
        popUpTitle='Bulk Import'
        open={open}
        onClose={onCloseBulkImport}
      >
        <div className='flex flex-col items-center gap-7 w-full h-full mt-16'>
          <SvgIcon
            component={FileImportIcon}
            viewBox='0 0 108 107'
            sx={{ width: "100px", height: "100px" }}
          />

          {fileChosen === undefined && (
            <FileDndArea
              setFileChosen={setFileChosen}
              text={`Drop your .CSV file to create new ${
                importTarget === ImportTarget.STUDENT
                  ? "students"
                  : "teachers/administrators"
              }`}
              accept='.csv'
            />
          )}

          {fileChosen != undefined && isValidating && (
            <ValidationProgress
              importTarget={importTarget}
              fileChosen={fileChosen}
              setIsValidating={setIsValidating}
              setValidationSuccess={setValidationSuccess}
              resetFileChosen={() => setFileChosen(undefined)}
            />
          )}

          {fileChosen != undefined &&
            !isValidating &&
            validationSuccess &&
            uploadState === "idle" && (
              <ProcessCsv
                columns={
                  importTarget === ImportTarget.STUDENT
                    ? ["name", "email", "student_id"]
                    : ["name", "email", "staff_id", "role"]
                }
                fileChosen={fileChosen}
                validationSuccess={validationSuccess}
                setCreateData={handleProcessed}
                handleCancelUpload={handleCancelUpload}
              />
            )}

          {fileChosen != undefined && uploadState === "uploading" && (
            <Typography variant='caption' className='text-center'>
              Uploading {fileChosen?.name}...
            </Typography>
          )}

          {fileChosen != undefined && uploadState === "done" && (
            <div className='flex flex-col items-center gap-2 w-full h-full'>
              <div className='flex flex-row justify-center gap-10 w-full'>
                <Typography variant='caption' className='text-center'>
                  {fileChosen?.name}
                </Typography>
                <div className='flex flex-row justify-start items-center gap-3'>
                  <Typography variant='caption' className='text-center'>
                    Uploaded!
                  </Typography>
                  <SvgIcon
                    component={FileImportedIcon}
                    viewBox='0 0 25 25'
                    sx={{ width: "25px" }}
                  />
                </div>
              </div>
              <Typography variant='caption' className='text-center'>
                {uploadMessage}
              </Typography>
            </div>
          )}

          {fileChosen != undefined && uploadState === "error" && (
            <div className='flex flex-col items-center gap-2 w-full h-full'>
              <ul
                className='w-full max-h-48 overflow-y-auto text-left text-xs list-disc pl-6'
                style={{ color: "#FF6D56" }}
              >
                {uploadErrors.slice(0, 21).map((message, index) => (
                  <li key={index}>{message}</li>
                ))}
                {uploadErrors.length > 21 && (
                  <li>and {uploadErrors.length - 21} more.</li>
                )}
              </ul>
              <button
                style={{ backgroundColor: "#E17968", color: "#FFFFFF" }}
                className='px-3 py-1 my-2 rounded w-fit'
                onClick={resetStates}
              >
                Upload Another File
              </button>
            </div>
          )}
        </div>
      </PopUpModal>
    </>
  );
};

export default BulkImportPopUp;
