import { useMemo } from 'react';
import { CheckCircle, Copy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InlineAlert } from '@/components/ui/inline-alert';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ImportType, ParsedRow, ValidationResult, IMPORT_FIELD_CONFIGS, getImportTypeLabel } from '@/lib/importUtils';
import { formatCurrency } from '@/lib/constants';
import { countFlows, isAmountRule } from '@/lib/moneyDirection';

interface ImportPreviewProps {
  importType: ImportType;
  parsedRows: ParsedRow[];
  validation: ValidationResult;
  skipDuplicates: boolean;
  onSkipDuplicatesChange: (skip: boolean) => void;
  swapDirection?: boolean | undefined;
  onSwapDirectionChange?: ((swap: boolean) => void) | undefined;
}

export function ImportPreview({
  importType,
  parsedRows,
  validation,
  skipDuplicates,
  onSkipDuplicatesChange,
  swapDirection = false,
  onSwapDirectionChange,
}: ImportPreviewProps) {
  const fieldConfigs = IMPORT_FIELD_CONFIGS[importType];
  
  const stats = useMemo(() => {
    const validRows = parsedRows.filter(r => r.errors.length === 0);
    const duplicateRows = parsedRows.filter(r => r.isDuplicate);
    const errorRows = parsedRows.filter(r => r.errors.length > 0);
    const rowsToImport = skipDuplicates 
      ? validRows.filter(r => !r.isDuplicate)
      : validRows;

    return {
      total: parsedRows.length,
      valid: validRows.length,
      duplicates: duplicateRows.length,
      errors: errorRows.length,
      toImport: rowsToImport.length,
    };
  }, [parsedRows, skipDuplicates]);

  // Money in or out, shown for transactions only
  const showDirection = importType === 'transactions';
  const direction = useMemo(() => {
    const valid = parsedRows.filter(r => r.errors.length === 0);
    return {
      ...countFlows(valid.map(r => ({ flow: r.data["flow"] === 'in' ? 'in' as const : 'out' as const }))),
      decidedByAmount: valid.filter(r => r.data["flowRule"] && isAmountRule(r.data["flowRule"])).length,
    };
  }, [parsedRows]);

  const displayRows = useMemo(() => {
    return parsedRows.slice(0, 50); // Show first 50 rows
  }, [parsedRows]);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Review import</h2>
        <p className="text-muted-foreground">
          Review the data before importing {getImportTypeLabel(importType).toLowerCase()}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Rows" value={stats.total} />
        <StatCard label="Valid" value={stats.valid} variant="success" />
        <StatCard label="Duplicates" value={stats.duplicates} variant="warning" />
        <StatCard label="Errors" value={stats.errors} variant="error" />
      </div>

      {/* Validation Alerts */}
      {validation.errors.length > 0 && (
        <InlineAlert variant="destructive">
          <div>
            <span className="font-medium">Validation Errors</span>
            <ul className="list-disc list-inside mt-2">
              {validation.errors.map((error, i) => (
                <li key={i}>{error}</li>
              ))}
            </ul>
          </div>
        </InlineAlert>
      )}

      {validation.warnings.length > 0 && (
        <InlineAlert variant="warning">
          <div>
            <span className="font-medium">Warnings</span>
            <ul className="list-disc list-inside mt-2">
              {validation.warnings.map((warning, i) => (
                <li key={i}>{warning}</li>
              ))}
            </ul>
          </div>
        </InlineAlert>
      )}

      {/* Duplicate Handling */}
      {stats.duplicates > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Checkbox
                id="skip-duplicates"
                checked={skipDuplicates}
                onCheckedChange={(checked) => onSkipDuplicatesChange(!!checked)}
              />
              <label htmlFor="skip-duplicates" className="text-sm cursor-pointer">
                Skip {stats.duplicates} duplicate row(s) during import
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Summary */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-5 w-5 text-primary" />
            <span className="font-medium">
              Ready to import {stats.toImport} {getImportTypeLabel(importType).toLowerCase()}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Data Preview Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            Data Preview
            {parsedRows.length > 50 && (
              <Badge variant="secondary">Showing first 50 of {parsedRows.length}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {showDirection && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                {direction.moneyIn} money in, {direction.moneyOut} money out
              </p>
              {direction.decidedByAmount > 0 && onSwapDirectionChange && (
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="swap-direction"
                    className="mt-0.5"
                    checked={swapDirection}
                    onCheckedChange={(checked) => onSwapDirectionChange(!!checked)}
                    aria-describedby="swap-direction-hint"
                  />
                  <div className="space-y-1">
                    <label htmlFor="swap-direction" className="text-sm cursor-pointer">
                      Swap money in and money out
                    </label>
                    <p id="swap-direction-hint" className="text-xs text-muted-foreground">
                      For card files that list purchases as positive amounts. Changes {direction.decidedByAmount} row(s) decided by the amount.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
          <ScrollArea className="h-[300px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="border-b">
                  <th className="text-left p-2 font-medium text-muted-foreground w-12">Row</th>
                  <th className="text-left p-2 font-medium text-muted-foreground w-20">Status</th>
                  {fieldConfigs.slice(0, 4).map(field => (
                    <th key={field.name} className="text-left p-2 font-medium text-muted-foreground">
                      {field.label}
                    </th>
                  ))}
                  {showDirection && (
                    <th className="text-left p-2 font-medium text-muted-foreground">Direction</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {displayRows.map((row, i) => (
                  <tr 
                    key={i} 
                    className={`border-b border-muted ${
                      row.errors.length > 0 
                        ? 'bg-destructive/10' 
                        : row.isDuplicate 
                        ? 'bg-warning/10' 
                        : ''
                    }`}
                  >
                    <td className="p-2 text-muted-foreground">{row.rowNumber}</td>
                    <td className="p-2">
                      {row.errors.length > 0 ? (
                        <Badge variant="destructive" className="text-xs">Error</Badge>
                      ) : row.isDuplicate ? (
                        <Badge variant="warning" className="text-xs">
                          <Copy className="h-3 w-3 mr-1" />
                          Duplicate
                        </Badge>
                      ) : (
                        <Badge variant="success" className="text-xs">OK</Badge>
                      )}
                    </td>
                    {fieldConfigs.slice(0, 4).map(field => (
                      <td key={field.name} className="p-2 truncate max-w-[150px]">
                        {field.type === 'number' && field.name !== 'apr'
                          ? formatCurrency(row.data[field.name] || 0)
                          : row.data[field.name] ?? '-'}
                      </td>
                    ))}
                    {showDirection && (
                      <td className="p-2 whitespace-nowrap">
                        {row.errors.length > 0 ? (
                          '-'
                        ) : row.data["flow"] === 'in' ? (
                          <Badge variant="success" className="text-xs">Money in</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">Money out</Badge>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  variant?: 'default' | 'success' | 'warning' | 'error' | undefined;
}

function StatCard({ label, value, variant = 'default' }: StatCardProps) {
  const colorClasses = {
    default: 'text-foreground',
    success: 'text-success',
    warning: 'text-warning',
    error: 'text-destructive',
  };

  return (
    <Card>
      <CardContent className="p-4 text-center">
        <p className={`text-2xl font-bold ${colorClasses[variant]}`}>{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
