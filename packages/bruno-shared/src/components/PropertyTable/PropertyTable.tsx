import React from 'react';
import { SecretValue } from '../../ui/SecretValue/SecretValue';
import { VariableText } from '../VariableText/VariableText';
import { TruncatedText } from '../TruncatedText/TruncatedText';
import { Description } from '../Description/Description';
import { DisabledBadge } from '../DisabledBadge/DisabledBadge';
import { InheritedSourceLink } from '../InheritedSourceLink/InheritedSourceLink';
import type { InheritedSource } from '../../utils/request';
import { cx } from '../../utils/cx';
import { StyledWrapper } from './StyledWrapper';

export interface PropertyRow {
  label: string;
  value?: string;
  type?: string;
  secret?: boolean;
  node?: React.ReactNode;
  disabled?: boolean;
  description?: string;
  testId?: string;
  inheritedSource?: InheritedSource;
}

interface PropertyTableProps {
  rows: PropertyRow[];
  emptyMessage?: string;
  className?: string;
  testId?: string;
  hideRowBorders?: boolean;
  onNavigate?: (uuid: string) => void;
}

const hasNoValue = (row: PropertyRow): boolean =>
  row.node === undefined && !row.secret && (row.value ?? '') === '';

const ValueCell: React.FC<{ row: PropertyRow; testId?: string }> = ({ row, testId }) => {
  if (row.node !== undefined) return <>{row.node}</>;
  if (row.secret)
    return <SecretValue value={<VariableText value={row.value ?? ''} />} testId={testId && `${testId}-secret`} />;
  if (hasNoValue(row))
    return (
      <span className="property-value-placeholder" data-testid={testId && `${testId}-empty-value`}>
        (empty)
      </span>
    );
  return (
    <TruncatedText text={row.value ?? ''}>
      <VariableText value={row.value ?? ''} />
    </TruncatedText>
  );
};

export const PropertyTable: React.FC<PropertyTableProps> = ({ rows, emptyMessage, className, testId = 'property-table', hideRowBorders = false, onNavigate }) => (
  <StyledWrapper
    className={cx(
      'property-table',
      {
        'property-table--no-row-borders': hideRowBorders,
        'property-table--framed': rows.length > 0 && !hideRowBorders
      },
      className
    )}
    data-testid={testId}
  >
    {rows.length === 0 ? (
      emptyMessage ? (
        <p className="property-empty-message" data-testid={testId ? `${testId}-empty` : undefined}>{emptyMessage}</p>
      ) : null
    ) : (
      <dl className="property-box">
        {rows.map((row, index) => {
          const rowTestId = testId && row.testId ? `${testId}-${row.testId}` : undefined;
          const showType = Boolean(row.type) && !hasNoValue(row);
          const hasTrailing = showType || Boolean(row.disabled) || Boolean(row.inheritedSource);
          return (
            <div className="property-row" data-testid="property-row" key={`${row.label}-${index}`}>
              <dt className="property-key"><TruncatedText text={row.label} /></dt>
              <dd className="property-value-cell" data-testid={rowTestId}>
                <div className="property-value-line" data-testid="property-value-line">
                  <div className="property-value-main" data-testid="property-value"><ValueCell row={row} testId={rowTestId} /></div>
                </div>
              </dd>
              {hasTrailing ? (
                <div className="property-trailing" data-testid="property-trailing">
                  {showType ? <span className="property-type" data-testid="property-type">{row.type}</span> : null}
                  {row.disabled ? <DisabledBadge /> : null}
                  {row.inheritedSource ? (
                    <InheritedSourceLink source={row.inheritedSource} itemName={row.label} onNavigate={onNavigate} />
                  ) : null}
                </div>
              ) : null}
              <Description text={row.description} />
            </div>
          );
        })}
      </dl>
    )}
  </StyledWrapper>
);

export default PropertyTable;
