import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  Button,
  Input,
  message,
  Spin,
  Alert,
  Tag,
  Table,
  Pagination,
  Space,
  notification,
  Form,
  DatePicker,
} from 'antd';
import {
  UploadOutlined,
  SearchOutlined,
  FileTextOutlined,
  CopyFilled,
} from '@ant-design/icons';
import ReactJson from 'react-json-view';
import jsonWorkerCode from './jsonWorker.js';
import './index.less';
import Replay from '../Replay';
import ErrCode from '../ErrCode';

interface SearchResultItem {
  path: string;
  value: any;
  parent: any;
  index?: number;
}

const LocalLog: React.FC = () => {
  // 状态管理
  const [jsonData, setJsonData] = useState<any[]>([]);
  const [filteredData, setFilteredData] = useState<SearchResultItem[]>([]);
  const [pageFilteredData, setPageFilteredData] = useState<SearchResultItem[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [jsonObj, setJsonObj] = useState(null);
  const [textLog, setTextLog] = useState('');
  const [fileSize, setFileSize] = useState('');
  const jsonWorker = useRef<Worker | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  // 初始化Web Worker
  useEffect(() => {
    if (window.Worker) {
      const blob = new Blob([jsonWorkerCode], {
        type: 'application/javascript',
      });
      const workerUrl = URL.createObjectURL(blob);
      jsonWorker.current = new Worker(workerUrl);
      jsonWorker.current.onerror = (error) => {
        console.error('Worker error:', error);
      };

      jsonWorker.current.onmessage = (e) => {
        setLoading(false);
        if (e.data.type === 'parsed') {
          const data = e.data.payload;
          setJsonData(data);
          setFilteredData(data);
          setError('');
        } else if (e.data.type === 'advancedSearchResult') {
          debugger;
          setFilteredData(e.data.payload);
          setError('');
        } else if (e.data.type === 'error') {
          setError(e.data.message);
          message.error(e.data.message);
        }
      };

      jsonWorker.current.onerror = (error) => {
        setLoading(false);
        setError(`Worker error: ${error.message}`);
        console.error('Worker error:', error);
      };
    } else {
      setError('您的浏览器不支持Web Worker，无法处理大型JSON文件');
    }

    return () => {
      if (jsonWorker.current) {
        jsonWorker.current.terminate();
      }
    };
  }, []);

  // 文件处理函数
  const handleFileImport = (file: File) => {
    if (!file) return;
    if (file.type !== 'text/plain' && !file.name.endsWith('.txt')) {
      message.error('请上传TXT格式的文件');
      return;
    }

    setLoading(true);
    setError('');
    setFileSize(formatFileSize(file.size));

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        if (jsonWorker.current) {
          jsonWorker.current.postMessage({
            type: 'parse',
            payload: content,
          });
        }
      } catch (err) {
        setLoading(false);
        setError('文件读取失败: ' + (err as Error).message);
      }
    };
    reader.onerror = () => {
      setLoading(false);
      setError('文件读取错误');
    };
    reader.readAsText(file);
  };

  // 表格列定义 - 与index.tsx保持一致
  const columns = [
    { title: '日期', dataIndex: 'time', key: 'time', width: 150, fixed: true },
    {
      title: '类型',
      dataIndex: 'logType',
      key: 'logType',
      width: 200,
      fixed: true,
      render(info: string) {
        if (!info) return info;
        const list = info.split('\n');
        if (list.length <= 1) return info;
        return (
          <div>
            <p style={{ color: 'red' }}>{list[0]}</p>
            <p>{list[1]}</p>
          </div>
        );
      },
    },
    {
      title: '日志内容',
      dataIndex: 'loggerInfo',
      key: 'loggerInfo',
      textWrap: 'word-break',
      ellipsis: true,
      className: 'tablelogInfo',
      render(info: string, record: any) {
        if (record.logType === 'recordVideo') {
          return '-';
        }
        return info.slice(0, 50);
      },
    },
    {
      title: '操作',
      width: 100,
      render: (_, record: any) => {
        let btn = [];
        if (record.recordEvent && record.recordEvent.length) {
          btn.push(<Replay data={record.recordEvent} />);
        }
        if (record.sourceContent && record.originalPosition?.column) {
          btn.push(<ErrCode data={record} />);
        }
        btn.push(
          <CopyFilled
            style={{ fontSize: 20 }}
            onClick={() => {
              const tkl = document.getElementById('copyDom');
              if (tkl) {
                tkl.value = record.loggerInfo || '';
                tkl.select();
                document.execCommand('Copy');
                notification.success({ message: '复制成功', duration: 1 });
              }
            }}
          />,
        );
        return <Space>{btn}</Space>;
      },
    },
  ];

  // 处理分页变化
  const handleTableChange = (s: any, p: any) => {
    setCurrentPage(s);
    setPageSize(p);
  };

  // 处理文件解析完成后的分页设置
  useEffect(() => {
    setTotalItems(filteredData.length);
    setPageFilteredData(
      filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    );
  }, [filteredData, currentPage, pageSize]);

  // 辅助函数：格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleClickTableH = (rowData = {} as any) => {
    const { loggerInfo } = rowData;
    let isJson = false;
    try {
      let json = JSON.parse(loggerInfo);
      isJson = typeof json === 'object';
    } catch (err) {}
    if (isJson) {
      setJsonObj(JSON.parse(loggerInfo));
    } else {
      setJsonObj(null);
      setTextLog(loggerInfo);
    }
  };

  const onFinish = (values: any) => {
    setLoading(true);
    setCurrentPage(1); // 重置为第一页
    const { start, end } = values;
    if (start) {
      values.start = new Date(start);
    }
    if (end) {
      values.end = new Date(end);
    }
    try {
      if (jsonWorker.current) {
        // 使用Web Worker进行后台筛选，避免主线程阻塞
        jsonWorker.current.postMessage({
          type: 'advancedSearch',
          payload: {
            data: jsonData,
            query: values,
            page: 1,
            pageSize: pageSize,
          },
        });
      }
    } catch (error) {
      setLoading(false);
      message.error('查询处理失败: ' + (error as Error).message);
    }
  };

  return (
    <div className="local-log-container">
      <div className="local-log-header">
        <h2>本地日志查看</h2>
        <div className="file-info">
          {fileSize && <Tag color="green">文件大小: {fileSize}</Tag>}
          {jsonData.length > 0 && (
            <Tag color="purple">数据条目: {jsonData.length}</Tag>
          )}
        </div>
      </div>

      <div className="import-section">
        <Upload
          name="file"
          beforeUpload={() => false}
          showUploadList={false}
          onChange={({ file }) => handleFileImport(file as File)}
        >
          <Button icon={<UploadOutlined />}>上传TXT文件</Button>
        </Upload>
      </div>

      <div className="search-section">
        <Form onFinish={onFinish} layout="inline" style={{ marginBottom: 10 }}>
          <Form.Item label="开始时间" name="start">
            <DatePicker showTime />
          </Form.Item>
          <Form.Item label="结束时间" name="end">
            <DatePicker showTime />
          </Form.Item>
          <Form.Item label="类型" name="logType">
            <Input />
          </Form.Item>
          <Form.Item label="内容" name="infoText">
            <Input />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit">
              查询
            </Button>
          </Form.Item>
        </Form>
        {/* <Button type="primary" onClick={handleSearch} style={{ marginLeft: 8 }}>
          搜索
        </Button> */}
      </div>

      {error && (
        <Alert
          message="错误"
          description={error}
          type="error"
          showIcon
          style={{ margin: 16 }}
        />
      )}

      <div className="content-container">
        <div className="list-container">
          <Spin spinning={loading} tip="处理中...">
            <div>
              <div className="boxMain">
                <Table
                  columns={columns}
                  dataSource={pageFilteredData}
                  rowKey="id"
                  pagination={false}
                  scroll={{ x: 'max-content', y: 600 }}
                  onChange={handleTableChange}
                  size="middle"
                  bordered
                  className="logTable"
                  onRow={(record) => {
                    return { onClick: handleClickTableH.bind(null, record) };
                  }}
                />

                <div className="jsonShow">
                  <h3>日志详情</h3>
                  {jsonObj ? (
                    <ReactJson
                      theme={'bespin'}
                      src={jsonObj}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      name={false}
                    />
                  ) : (
                    <div>{textLog}</div>
                  )}
                </div>
              </div>

              <div style={{ textAlign: 'right', marginTop: 16 }}>
                <Pagination
                  current={currentPage}
                  pageSize={pageSize}
                  total={totalItems}
                  onChange={handleTableChange}
                  showSizeChanger
                  showQuickJumper
                  showTotal={(total) => `共 ${total} 条记录`}
                  pageSizeOptions={[
                    '10',
                    '20',
                    '50',
                    '100',
                    '500',
                    '1000',
                    '2000',
                    '5000',
                    '10000',
                  ]}
                />
              </div>
            </div>
          </Spin>
        </div>

        <textarea
          title="复制详情"
          id="copyDom"
          style={{ opacity: 0, position: 'absolute' }}
        />
      </div>
    </div>
  );
};

export default LocalLog;
