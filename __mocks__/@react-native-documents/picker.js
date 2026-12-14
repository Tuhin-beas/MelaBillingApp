const types = {
  allFiles: '*/*',
  csv: ['text/csv', 'text/comma-separated-values'],
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const errorCodes = {
  OPERATION_CANCELED: 'OPERATION_CANCELED',
  IN_PROGRESS: 'ASYNC_OP_IN_PROGRESS',
  UNABLE_TO_OPEN_FILE_TYPE: 'UNABLE_TO_OPEN_FILE_TYPE',
  NULL_PRESENTER: 'NULL_PRESENTER',
};

const pick = jest.fn(async () => [
  {
    uri: 'file:///tmp/products.xlsx',
    name: 'products.xlsx',
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
]);

const isErrorWithCode = jest.fn(
  err => Boolean(err && typeof err === 'object' && 'code' in err),
);

module.exports = {
  pick,
  types,
  errorCodes,
  isErrorWithCode,
};
