import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'umi';
import {
  CopyFilled,
  QuestionCircleOutlined,
  DownloadOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons';
import pako from 'pako';
// import 'antd/dist/antd.css';
import {
  Button,
  DatePicker,
  Table,
  Form,
  Input,
  notification,
  Drawer,
  Progress,
  message,
  Switch,
  Tooltip,
  Tag,
} from 'antd';
import styles from './index.less';
import initIo from './socket.js';
// import initIo from './wss.js';
import { Menu } from 'antd';
import {
  MailOutlined,
  AppstoreOutlined,
  LinkOutlined,
  ApiOutlined,
  SwapOutlined,
  FileOutlined,
} from '@ant-design/icons';
import RealLog from './RealLog';
import Replay from './Replay';
import ErrCode from './ErrCode';

// import the react-json-view component
import ReactJson from 'react-json-view';
import WhiteUser from './WhiteUser/index';

// use the component in your app!

var socket = {};

export default function IndexPage() {
  const chunkDataList = useRef([]);
  const location = useLocation();
  const { roomId } = location.query || {};
  const [downloadingMap, setDownloadingMap] = useState<Record<string, boolean>>(
    {},
  );
  const columns = [
    // { title: '序号', dataIndex: 'id', key: 'id', width: 100, fixed: true },
    { title: '日期', dataIndex: 'time', key: 'time', width: 150, fixed: true },
    {
      title: '类型',
      dataIndex: 'logType',
      key: 'logType',
      width: 200,
      fixed: true,
      render(info, record) {
        const list = info.split('\\n');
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
      ellipsis: true,
      textWrap: 'word-break',
      className: 'tablelogInfo',
      render(info: string, record) {
        if (record.logType === 'recordVideo') {
          return '-';
        }

        // 如果hasLoggerData为true，显示下载图标或loading图标
        if (record.hasLoggerData || record.hasRecordEvent) {
          // 检查当前记录是否正在下载
          const isDownloading = downloadingMap[record.id];

          return (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span>{info && info.slice(0, 20)}</span>
              {isDownloading ? (
                <LoadingOutlined style={{ marginLeft: 8 }} />
              ) : (
                <>
                  <DownloadOutlined
                    style={{
                      marginLeft: 8,
                      color: '#1890ff',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      getDetil(record);
                    }}
                    title="下载完整日志"
                  />
                  {record.hasRecordEvent && (
                    <PlayCircleOutlined
                      style={{ marginLeft: 10, fontSize: 20, color: '#8c8c8c' }}
                      onClick={() => {
                        getDetil(record);
                      }}
                    />
                  )}
                </>
              )}
            </div>
          );
        }

        return info && info.slice(0, 100);
      },
    },
    {
      title: '操作',
      width: 100,
      render(info) {
        let btn = [];
        if (info.recordEvent && info.recordEvent.length) {
          btn.push(<Replay data={info.recordEvent} />);
        }
        if (info.sourceContent && info.originalPosition?.column) {
          btn.push(<ErrCode data={info} />);
        }
        btn.push(
          <CopyFilled
            key="copy"
            style={{ fontSize: 20 }}
            onClick={() => {
              const tkl = document.getElementById('copyDom');
              tkl.value = info.loggerInfo;
              tkl.select();
              document.execCommand('Copy');
              notification.success({
                message: '复制成功',
                duration: 1,
              });
            }}
          />,
        );
        return btn;
      },
    },
  ];
  const [loggerList, setLoggerList] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [loding, setLoding] = useState(false);
  const [jsonObj, setJsonObj] = useState(null);
  const [textLog, setTextLog] = useState('');
  const [filterData, setFilterData] = useState({ isSaveDataMode: true });
  const [current, setCurrent] = useState('logInfo');
  const [userId, setUserId] = useState('');
  const [isConnection, setIsConnection] = useState(false);
  const [userIdList, setUserIdList] = useState([]) as any;
  const [userList, setUserList] = useState([]) as any;

  const [isOpenDrawer, setIsOpenDrawer] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
    pageSizeOptions: [1, 5, 10, 100, 200, 500, 1000, 2000, 5000, 10000],
    defaultPageSize: 10,
  });

  const currentUser = userList.find((u) => u.userId === userId);

  // 新增省流模式状态，默认开启
  const [isSaveDataMode, setIsSaveDataMode] = useState(true);

  useEffect(async () => {
    socket = await initIo({ roomId, onConnection, onClosed, onGetUser });

    socket.on('responseData', ({ data, state = 100, msg = '' }) => {
      if (state != 100) {
        message.error(msg);
        setLoding(false);
        return;
      }
      let {
        data: compressedData,
        total,
        pageIndex,
        pageSize,
        compressed,
        chunkInfo,
      } = data;
      // 新增解压逻辑
      let dataList = compressedData || data.dataList;
      if (compressed === 'chunk') {
        const { currentChunk, totalChunks, size } = chunkInfo;
        const newProgress = Math.round((currentChunk / totalChunks) * 100);
        setProgress(newProgress);
        dataList && (chunkDataList.current[currentChunk - 1] = atob(dataList));
        if (currentChunk < totalChunks) {
          return false;
        }

        const combinedBase64 = chunkDataList.current.join('');
        chunkDataList.current = [];
        const binaryString = combinedBase64;
        const uintArray = new Uint8Array(size);
        for (let i = 0; i < binaryString.length; i++) {
          uintArray[i] = binaryString.charCodeAt(i);
        }
        const originalData = JSON.parse(
          pako.inflate(uintArray, { to: 'string' }),
        );
        dataList = originalData;
      }
      if (compressed === 'gzip') {
        try {
          const byteArray = new Uint8Array(
            atob(compressedData)
              .split('')
              .map((c) => c.charCodeAt(0)),
          );
          const uncompressed = pako.ungzip(byteArray, { to: 'string' });
          dataList = JSON.parse(uncompressed);
        } catch (err) {
          console.error('解压失败:', err);
        }
      }
      setPagination({
        ...pagination,
        total,
        current: pageIndex,
        pageSize,
      });

      dataList.forEach((item) => {
        if (typeof item.loggerInfo !== 'string') {
          item.loggerInfo = JSON.stringify(item.loggerInfo);
        }
      });

      console.log('请求到参数');
      setLoggerList(dataList);
      setLoding(false);
      setProgress(0);
    });
    socket.on('responseDetail', ({ data, state = 100, msg = '' }) => {
      if (state != 100) {
        message.error(msg);
        setLoding(false);
        return;
      }
      let { data: compressedData, compressed, chunkInfo } = data;
      // 新增解压逻辑
      if (compressed === 'chunk') {
        const { currentChunk, totalChunks, size } = chunkInfo;
        const newProgress = Math.round((currentChunk / totalChunks) * 100);
        compressedData &&
          (chunkDataList.current[currentChunk - 1] = atob(compressedData));
        if (currentChunk < totalChunks) {
          return false;
        }

        const combinedBase64 = chunkDataList.current.join('');
        chunkDataList.current = [];
        const binaryString = combinedBase64;
        const uintArray = new Uint8Array(size);
        for (let i = 0; i < binaryString.length; i++) {
          uintArray[i] = binaryString.charCodeAt(i);
        }
        const originalData = JSON.parse(
          pako.inflate(uintArray, { to: 'string' }),
        );
        compressedData = originalData;
      }
      let { recordEvent, loggerInfo, infoData } = compressedData;

      setLoggerList((prevLoggerList: any) =>
        prevLoggerList.map((item: any) =>
          item.id === data.id
            ? {
                ...item,
                recordEvent,
                loggerInfo: loggerInfo || item.loggerInfo,
                infoData,
                hasRecordEvent: false,
                hasLoggerData: false,
              }
            : item,
        ),
      );
      setDownloadingMap((prev) => ({ ...prev, [data.id]: false }));
    });

    queryArr();
  }, []);

  const onConnection = ({ userId = '' }) => {
    setUserId(userId);
    setIsConnection(true);
  };
  const onClosed = () => {
    setIsConnection(false);
    setLoding(false);
  };
  const onGetUser = (
    users: Array<{ roomId: string; version: string }> = [],
  ) => {
    setUserIdList(users.map((user) => String(user.roomId)));
    let map: any = {};
    setUserList(
      users.map((user, i) => {
        const [name, zid] = user.roomId.split('_');
        users.some((u, i2) => {
          if (u.roomId.startsWith(`${name}`)) {
            map[`${name}`] = i2;
            return true;
          }
        });
        return {
          userId: user.roomId,
          defaultName: map[`${name}`] === i ? name : user.roomId,
          version: user.version,
        };
      }),
    );
    if (users.some((u) => u.roomId === userId)) {
      setLoding(false);
    } else {
      setIsConnection(true);
      setLoding(false);
    }
  };
  const queryArr = (parmse: any = {}) => {
    setLoding(true);
    const { current, pageSize } = pagination;
    socket.emit('query', {
      pageSize: pageSize,
      pageIndex: current,
      ...filterData,
      ...parmse,
    });
  };

  const handleClick = (e: any) => {
    console.log('click ', e);
    if (e.key === 'localLog') {
      window.open(
        window.location.origin + process.env.APP_BASE + '#' + '/localLog',
        '_blank',
      );
      return;
    }
    setCurrent(e.key);
  };

  function getDetil(record: any) {
    setDownloadingMap((prev) => ({ ...prev, [record.id]: true }));
    if (socket) {
      socket.emit('queryDetail', { id: record.id });
    }
  }

  const onFinish = (values: any) => {
    console.log('finish:', values);
    const { start, end, logType, infoText } = values;
    const data = {
      start: start ? new Date(start).getTime() : undefined,
      end: end ? new Date(end).getTime() : undefined,
      logType,
      infoText,
      isSaveDataMode, // 添加省流模式参数
    };
    setFilterData(data);
    queryArr({ ...data, pageIndex: 1 });
  };
  const onChange = (pageIndex, pageSize) => {
    setPagination({
      ...pagination,
      current: pageIndex,
      pageSize,
    });
    queryArr({
      pageIndex,
      pageSize,
    });
  };

  const markRows = (record) => {
    switch (record.logType) {
      case 'err':
        return styles.errorRows;
      default:
        return '';
    }
  };
  const handleClickTableH = (rowData = {} as any) => {
    const { loggerInfo } = rowData;
    let isJson = false;
    try {
      let json = JSON.parse(loggerInfo);
      isJson = typeof json === 'object';
    } catch (err) {}
    setSelectedRowKeys([rowData.id]);
    if (isJson) {
      setJsonObj(JSON.parse(loggerInfo));
    } else {
      setJsonObj(null);
      setTextLog(loggerInfo);
    }
  };
  const handleShowUser = () => {
    setIsOpenDrawer(true);
  };
  const onCloseDrawer = () => {
    setIsOpenDrawer(false);
  };
  const handleCheckUser = (user) => {
    window.location.href =
      window.location.origin + process.env.APP_BASE + `#?roomId=${user}`;
    window.location.reload();
  };

  return (
    <div className={styles.logIndex}>
      <div className={styles.headMain}>
        <Menu onClick={handleClick} selectedKeys={[current]} mode="horizontal">
          <Menu.Item key="logInfo" icon={<MailOutlined />}>
            线上日志
          </Menu.Item>
          <Menu.Item key="realLog" icon={<AppstoreOutlined />}>
            线上控制台
          </Menu.Item>
          <Menu.Item key="whiteUser" icon={<AppstoreOutlined />}>
            名单配置
          </Menu.Item>
          <Menu.Item key="localLog" icon={<FileOutlined />}>
            本地日志
          </Menu.Item>
        </Menu>
        <div className={styles.connectionMain} onClick={handleShowUser}>
          {isConnection ? (
            <div>
              <span
                style={{ color: '#057805', marginLeft: 5, marginRight: 20 }}
              >
                <LinkOutlined
                  title="已连接"
                  style={{ fontSize: 20, color: '#057805' }}
                />
                <span>本地已连接</span>
              </span>
              {~userIdList.indexOf(userId) ? (
                <span>
                  <span style={{ marginRight: 20 }}>|</span>(已连接远程客户：{' '}
                  <span style={{ color: '#057805' }}>
                    {currentUser?.defaultName}
                  </span>
                  <Tag style={{ marginLeft: 5 }} color="blue">
                    v{currentUser?.version}
                  </Tag>
                  )
                </span>
              ) : (
                userId && (
                  <span style={{ color: '#E17874', marginLeft: 5 }}>
                    <ApiOutlined
                      title="已断开"
                      style={{ fontSize: 20, color: '#E17874' }}
                    />
                    <span>远程用户已断开</span>
                  </span>
                )
              )}
            </div>
          ) : (
            <span style={{ color: '#E17874', marginLeft: 5 }}>
              <ApiOutlined
                title="已断开"
                style={{ fontSize: 20, color: '#E17874' }}
              />{' '}
              <span>(本地已断开)</span>{' '}
            </span>
          )}
          <div style={{ marginLeft: 50, color: '#1677ff' }}>
            <SwapOutlined title="切换用户" style={{ fontSize: 18 }} />
            切换用户
          </div>
        </div>
      </div>

      <div
        style={{
          display: current === 'logInfo' ? 'block' : 'none',
          marginTop: 10,
        }}
      >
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
          {currentUser?.version >= '2.0.0' && (
            <Form.Item label="省流模式">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Switch
                  checked={isSaveDataMode}
                  onChange={(checked) => setIsSaveDataMode(checked)}
                  checkedChildren="开启"
                  unCheckedChildren="关闭"
                />
                <Tooltip
                  title="日志内容过大时开启该选项可以有效提升日志加载速度"
                  placement="right"
                >
                  <QuestionCircleOutlined
                    style={{ marginLeft: 8, color: '#1890ff' }}
                  />
                </Tooltip>
              </div>
            </Form.Item>
          )}

          <Form.Item>
            <Button type="primary" htmlType="submit">
              查询
            </Button>
          </Form.Item>
        </Form>
        <div className={styles.boxMain}>
          <Table
            columns={columns}
            dataSource={loggerList}
            pagination={{
              ...pagination,
              onChange,
              showSizeChanger: true, // 始终显示每页条数选择器
              showQuickJumper: true, // 始终显示快速跳转输入框
              showTotal: (total) => `共 ${total} 条数据`, // 始终显示总条数
              showLessItems: false, // 不使用精简模式
            }}
            loading={{
              spinning: loding,
              indicator: (
                <Progress percent={progress} type="circle" size={100} />
              ),
            }}
            scroll={{ y: 650 }}
            expandable={{
              expandedRowRender: (record) => (
                <p style={{ margin: 0 }}>{record.loggerInfo}</p>
              ),
            }}
            rowClassName={markRows}
            rowKey="id"
            className={styles.logTable}
            onRow={(record) => {
              return { onClick: handleClickTableH.bind(null, record) };
            }}
            rowSelection={{
              type: 'radio',
              columnWidth: 0,
              selectedRowKeys,
            }}
          />
          <div className={styles.jsonShow}>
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
      </div>
      <div style={{ display: current === 'realLog' ? 'block' : 'none' }}>
        <RealLog socket={socket} />
      </div>
      <div style={{ display: current === 'whiteUser' ? 'block' : 'none' }}>
        <WhiteUser />
      </div>

      <textarea
        title="复制详情"
        id="copyDom"
        style={{ opacity: 0, position: 'absolute' }}
      />
      <Drawer title="可连接的用户" onClose={onCloseDrawer} open={isOpenDrawer}>
        {userList.map((item) => (
          <Button
            type={item.userId == userId ? 'primary' : 'text'}
            size="small"
            style={{ marginRight: 5 }}
            onClick={handleCheckUser.bind(null, item.userId)}
            key={item.userId}
          >
            {item.defaultName}
            {item.version < '2.0.0' && (
              <Tag color="blue" style={{ marginLeft: 5, fontSize: 10 }}>
                v{item.version}
              </Tag>
            )}
          </Button>
        ))}
      </Drawer>
    </div>
  );
}
