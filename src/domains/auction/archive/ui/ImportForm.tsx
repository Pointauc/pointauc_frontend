import { Button, Code, Collapse, Grid, Group, List, Stack, Tabs, Text, Title } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import BlockIcon from '@mui/icons-material/Block';
import TaskIcon from '@mui/icons-material/Task';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { ArchivedLot } from '@models/slot.model';
import { parseLotsImportFile } from '@utils/slots.utils';

import { parseRawInput } from '../lib/parsers';
import { isExcelFile, readExcelRows } from '../lib/parsers/excelParser';
import { ArchiveData } from '../model/types';

import ExcelImportModal from './ExcelImportModal';
import styles from './ImportForm.module.css';
import ManualImport from './ManualImport';

interface PendingExcelImport {
  file: File;
  rows: unknown[][];
}

interface ImportFormProps {
  onImport: (data: ArchiveData, file?: File) => void;
  extraControls?: React.ReactNode;
  layout?: 'horizontal' | 'vertical';
}

const ImportForm = ({ onImport, extraControls, layout = 'vertical' }: ImportFormProps) => {
  const { t } = useTranslation();
  const [formatTab, setFormatTab] = useState<string | null>('csv');
  const [showManualImport, setShowManualImport] = useState<boolean>(false);
  const [pendingExcel, setPendingExcel] = useState<PendingExcelImport | null>(null);

  const handleFileUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    try {
      if (isExcelFile(file)) {
        const rows = await readExcelRows(file);
        if (rows.length === 0) {
          notifications.show({
            title: t('archive.notifications.error.import'),
            message: t('archive.import.excel.emptyFile'),
            color: 'red',
          });
          return;
        }
        setPendingExcel({ file, rows });
        return;
      }

      const data = await parseLotsImportFile(file);
      onImport({ lots: data }, file);
    } catch (error) {
      notifications.show({
        title: t('archive.notifications.error.import'),
        message: error instanceof Error ? error.message : t('archive.notifications.error.invalidFile'),
        color: 'red',
      });
    }
  };

  const handleExcelConfirm = (lots: ArchivedLot[]) => {
    if (!pendingExcel) return;
    const { file } = pendingExcel;
    setPendingExcel(null);
    onImport({ lots }, file);
  };

  const handleManualImportSubmit = (manualInput: string) => {
    onImport({ lots: parseRawInput(manualInput) });
  };

  return (
    <Grid align='flex-start' gap={layout === 'horizontal' ? 'xl' : 'sm'}>
      <Grid.Col span={layout === 'horizontal' ? 5 : 12} order={layout === 'horizontal' ? 0 : 1}>
        <Stack>
          <Title order={5} fw={400}>
            {t('archive.import.formats.title')}
          </Title>

          <Tabs value={formatTab} onChange={setFormatTab}>
            <Tabs.List>
              <Tabs.Tab value='csv'>{t('archive.import.formats.csv.tab')}</Tabs.Tab>
              <Tabs.Tab value='json'>{t('archive.import.formats.json.tab')}</Tabs.Tab>
              <Tabs.Tab value='excel'>{t('archive.import.formats.excel.tab')}</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value='csv' pt='md'>
              <Stack gap='md'>
                <Text component='div' size='sm' c='dimmed'>
                  <Trans
                    i18nKey='archive.import.formats.csv.description'
                    components={{
                      li: <List.Item fz='sm' />,
                      ul: <List />,
                    }}
                  />
                </Text>

                <div>
                  <Text size='sm' fw={500} mb='xs'>
                    {t('archive.import.formats.csv.exampleTitle')}
                  </Text>
                  <Code block className={styles.codeBlock}>
                    {t('archive.import.formats.csv.example')}
                  </Code>
                </div>
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value='json' pt='md'>
              <Stack gap='md'>
                <Text size='sm'>
                  <Trans
                    i18nKey='archive.import.formats.json.description'
                    components={{
                      a: <a href='https://en.wikipedia.org/wiki/JSON' target='_blank' rel='noopener noreferrer' />,
                    }}
                  />
                </Text>

                <div>
                  <Text size='sm' fw={500} mb='xs'>
                    {t('archive.import.formats.json.structureTitle')}
                  </Text>
                  <Code block className={styles.codeBlock}>
                    {t('archive.import.formats.json.structure')}
                  </Code>
                </div>

                <div>
                  <Text size='sm' fw={500} mb='xs'>
                    {t('archive.import.formats.json.exampleTitle')}
                  </Text>
                  <Code block className={styles.codeBlock}>
                    {t('archive.import.formats.json.example')}
                  </Code>
                </div>
              </Stack>
            </Tabs.Panel>

            <Tabs.Panel value='excel' pt='md'>
              <Stack gap='md'>
                <Text component='div' size='sm' c='dimmed'>
                  <Trans
                    i18nKey='archive.import.formats.excel.description'
                    components={{
                      li: <List.Item fz='sm' />,
                      ul: <List />,
                    }}
                  />
                </Text>
              </Stack>
            </Tabs.Panel>
          </Tabs>
        </Stack>
      </Grid.Col>
      <Grid.Col span={layout === 'horizontal' ? 7 : 12} order={layout === 'horizontal' ? 1 : 0}>
        <Stack gap='md'>
          <Dropzone onDrop={handleFileUpload}>
            <Group justify='center' gap='xl' mih={100} style={{ pointerEvents: 'none' }}>
              <Dropzone.Accept>
                <TaskIcon />
              </Dropzone.Accept>
              <Dropzone.Idle>
                <UploadFileIcon />
              </Dropzone.Idle>
              <Dropzone.Reject>
                <BlockIcon />
              </Dropzone.Reject>
              <div>
                <Text size='lg' inline>
                  {t('common.moveFileOrClick')}
                </Text>
              </div>
            </Group>
          </Dropzone>
          {layout === 'horizontal' && (
            <ManualImport onSubmit={handleManualImportSubmit} extraControls={extraControls} />
          )}
          {layout === 'vertical' && (
            <>
              <Button size='sm' variant='transparent' onClick={() => setShowManualImport(!showManualImport)}>
                {t('archive.import.manual')}
              </Button>
              <Collapse expanded={showManualImport}>
                <ManualImport onSubmit={handleManualImportSubmit} />
              </Collapse>
            </>
          )}
        </Stack>
      </Grid.Col>
      <ExcelImportModal
        opened={pendingExcel !== null}
        fileName={pendingExcel?.file.name ?? ''}
        rows={pendingExcel?.rows ?? []}
        onClose={() => setPendingExcel(null)}
        onConfirm={handleExcelConfirm}
      />
    </Grid>
  );
};

export default ImportForm;
