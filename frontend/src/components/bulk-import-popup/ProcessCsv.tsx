import { useEffect, useState } from "react";
import { parseBulkImportCsv } from "@base/utility/bulkImportCsv";
import LinearProgress from "@mui/material/LinearProgress";
import Typography from "@mui/material/Typography";

import SvgIcon from "@mui/material/SvgIcon";
import { ReactComponent as CancelIcon } from "assets/Cancel.svg";

interface ProcessCsvProps {
    fileChosen: File;
    validationSuccess: boolean;
    columns: string[];
    setCreateData: (rows: { [column: string]: string }[], lines: number[]) => void;
    handleCancelUpload: () => void;
}

const ProcessCsv = ({ fileChosen, validationSuccess, columns, handleCancelUpload, setCreateData }: ProcessCsvProps) => {
    const [processingProgress, setProcessingProgress] = useState<number>(0);

    useEffect(() => {
      if (!validationSuccess) return;
  
      const reader = new FileReader();
  
      reader.onload = e => {
        const text = e.target?.result?.toString() ?? "";
        const result = parseBulkImportCsv(text, columns);
        setProcessingProgress(100);
        // Validation already passed, so send every row in one go.
        // This no longer depends on an empty line at the end of the file.
        setCreateData(result.rows, result.lines);
      };
  
      reader.readAsText(fileChosen);
  
    }, [validationSuccess]);

    return <div className="flex flex-col items-center gap-2 w-full h-full">
        <div className="flex flex-row gap-2 items-center">
            <Typography 
                variant="caption" 
                className="text-center overflow-hidden overflow-ellipsis"
                sx={{ color: "#ABABAB", width: "100%" }}
            >Uploading: {fileChosen?.name}</Typography>

            <SvgIcon component={CancelIcon} viewBox="0 0 14 14" sx={{ width: "14px" }} onClick={handleCancelUpload} />
        </div>
    
        <LinearProgress 
            variant="determinate" 
            value={processingProgress}
            className="rounded"
            // color="primary"
            sx={{
                width: "20%",
                height: "8px",
                backgroundColor: "#D9D9D9",
                "& .MuiLinearProgress-bar": {
                    borderRadius: "1em",
                    backgroundColor: "#F4A295",
                }
            }}
        />
    </div>;
};

export default ProcessCsv;