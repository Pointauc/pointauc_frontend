import { Button, Checkbox, Group, Modal, NumberInput, Stack, Table, Text } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ArchivedLot } from '@models/slot.model';

import { parseExcelRows } from '../lib/parsers/excelParser';

const PREVIEW_LIMIT = 5;

interface ExcelImportModalProps {
  opened: boolean;
  fileName: string;
  rows: unknown[][];
  onClose: () => void;
  onConfirm: (lots: ArchivedLot[]) => void;
}

const ExcelImportModal = ({ opened, fileName, rows, onClose, onConfirm }: ExcelImportModalProps) => {
  const { t } = useTranslation();
  const [nameColumnIndex, setNameColumnIndex] = useState<number>(1);
  const [costColumnIndex, setCostColumnIndex] = useState<number>(2);
  const [skipFirstRow, setSkipFirstRow] = useState<boolean>(false);

  useEffect(() => {
    if (opened) {
      setNameColumnIndex(1);
      setCostColumnIndex(2);
      setSkipFirstRow(false);
    }
  }, [opened, fileName]);

  const parsedLots = useMemo(
    () => parseExcelRows(rows, { nameColumnIndex, costColumnIndex, skipFirstRow }),
    [rows, nameColumnIndex, costColumnIndex, skipFirstRow],
  );

  const previewLots = useMemo(() => parsedLots.slice(0, PREVIEW_LIMIT), [parsedLots]);

  const handleConfirm = () => {
    if (parsedLots.length === 0) return;
    onConfirm(parsedLots);
  };

  return (
    <Modal opened={opened} onClose={onClose} title={t('archive.import.excel.modalTitle')} centered size='md'>
      <Stack gap='md'>
        <Text size='sm' c='dimmed' truncate>
          {fileName}
        </Text>

        <Group grow>
          <NumberInput
            label={t('save.nameColumnIndex')}
            value={nameColumnIndex}
            onChange={(val) => setNameColumnIndex(Math.max(1, Number(val) || 1))}
            min={1}
            allowDecimal={false}
          />
          <NumberInput
            label={t('save.costColumnIndex')}
            value={costColumnIndex}
            onChange={(val) => setCostColumnIndex(Math.max(1, Number(val) || 1))}
            min={1}
            allowDecimal={false}
          />
        </Group>

        <Checkbox
          label={t('archive.import.excel.skipFirstRow')}
          checked={skipFirstRow}
          onChange={(e) => setSkipFirstRow(e.currentTarget.checked)}
        />

        <Stack gap='xs'>
          <Group justify='space-between' align='center'>
            <Text size='sm' fw={500}>
              {t('archive.import.excel.previewTitle')}
            </Text>
            <Text size='xs' c='dimmed'>
              {t('archive.import.excel.lotsCount', { count: parsedLots.length })}
            </Text>
          </Group>

          {previewLots.length > 0 ? (
            <Table striped withTableBorder withColumnBorders fz='sm'>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('archive.import.excel.nameColumn')}</Table.Th>
                  <Table.Th w={100}>{t('archive.import.excel.costColumn')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {previewLots.map((lot, index) => (
                  <Table.Tr key={`${lot.name}-${index}`}>
                    <Table.Td>{lot.name}</Table.Td>
                    <Table.Td>{lot.amount}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          ) : (
            <Text size='sm' c='dimmed'>
              {t('archive.import.excel.emptyPreview')}
            </Text>
          )}
        </Stack>

        <Group justify='flex-end' mt='xs'>
          <Button variant='default' onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={handleConfirm} disabled={parsedLots.length === 0}>
            {t('common.apply')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default ExcelImportModal;
