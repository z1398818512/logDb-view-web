import { useState, useEffect } from 'react';
import {
  Button,
  Input,
  Popconfirm,
  message,
  Modal,
  Tag,
  Space,
  Menu,
  Alert,
  Switch,
  Tooltip,
} from 'antd';
import { apiUrl, isAdmin } from '../../config/index';
import {
  AppstoreOutlined,
  BlockOutlined,
  EditOutlined,
} from '@ant-design/icons';

interface UserItem {
  name: string;
  remark: string;
}

// 在文件顶部导入VersionControl组件和CodeOutlined图标
import VersionControl from './VersionControl';
import { CodeOutlined } from '@ant-design/icons';

export default function WhiteUser() {
  // 当前选中的菜单 - 添加'versionControl'作为默认选项之一
  const [currentMenu, setCurrentMenu] = useState('whiteList');

  // 直连白名单相关状态
  const [whiteListDataSource, setWhiteListDataSource] = useState<UserItem[]>(
    [],
  );
  const [whiteListLoading, setWhiteListLoading] = useState(false);
  const [whiteListAddVisible, setWhiteListAddVisible] = useState(false);
  const [whiteListEditVisible, setWhiteListEditVisible] = useState(false);
  const [whiteListNewUser, setWhiteListNewUser] = useState('');
  const [whiteListNewRemark, setWhiteListNewRemark] = useState('');
  const [whiteListEditingItem, setWhiteListEditingItem] =
    useState<UserItem | null>(null);
  const [whiteListErrText, setWhiteListErrText] = useState('');

  // 禁用logDb名单相关状态
  const [disabledLogDbDataSource, setDisabledLogDbDataSource] = useState<
    UserItem[]
  >([]);
  const [disabledLogDbLoading, setDisabledLogDbLoading] = useState(false);
  const [disabledLogDbAddVisible, setDisabledLogDbAddVisible] = useState(false);
  const [disabledLogDbEditVisible, setDisabledLogDbEditVisible] =
    useState(false);
  const [disabledLogDbNewUser, setDisabledLogDbNewUser] = useState('');
  const [disabledLogDbNewRemark, setDisabledLogDbNewRemark] = useState('');
  const [disabledLogDbEditingItem, setDisabledLogDbEditingItem] =
    useState<UserItem | null>(null);
  const [disabledLogDbErrText, setDisabledLogDbErrText] = useState('');
  // 添加全部禁用状态
  const [isAllDisabledLogDb, setIsAllDisabledLogDb] = useState(false);

  // 菜单点击处理
  const handleMenuClick = (e) => {
    setCurrentMenu(e.key);
  };

  // =================== 直连白名单功能 ===================

  // 获取直连白名单列表
  const fetchWhiteList = async () => {
    setWhiteListLoading(true);
    try {
      const response = await fetch(apiUrl + '/whiteUser/get');
      const data = await response.json();
      const list = data.data || [];
      // 确保数据格式正确
      const formattedList = list.map((item) =>
        typeof item === 'string' ? { name: item, remark: '' } : item,
      );
      setWhiteListDataSource(formattedList);
    } catch (error) {
      setWhiteListErrText('获取数据失败');
    } finally {
      setWhiteListLoading(false);
    }
  };

  // 删除直连白名单用户
  const handleWhiteListDelete = async (name: string) => {
    try {
      const response = await fetch(apiUrl + '/whiteUser/del', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('删除成功');
        fetchWhiteList(); // 刷新列表
      } else {
        message.error(data.error || '删除失败');
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 新增直连白名单用户
  const handleWhiteListAdd = async () => {
    if (!whiteListNewUser.trim()) {
      message.warning('用户名不能为空');
      return;
    }

    try {
      const response = await fetch(apiUrl + '/whiteUser/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: whiteListNewUser,
          remark: whiteListNewRemark,
        }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('添加成功');
        setWhiteListAddVisible(false);
        setWhiteListNewUser('');
        setWhiteListNewRemark('');
        fetchWhiteList(); // 刷新列表
      } else {
        message.error(data.error || '添加失败');
      }
    } catch (error) {
      message.error('添加失败');
    }
  };

  // 修改直连白名单用户备注
  const handleWhiteListEdit = async () => {
    if (!whiteListEditingItem || !whiteListNewUser.trim()) {
      message.warning('用户名不能为空');
      return;
    }

    try {
      const response = await fetch(apiUrl + '/whiteUser/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: whiteListNewUser,
          remark: whiteListNewRemark,
        }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('修改成功');
        setWhiteListEditVisible(false);
        setWhiteListNewUser('');
        setWhiteListNewRemark('');
        setWhiteListEditingItem(null);
        fetchWhiteList(); // 刷新列表
      } else {
        message.error(data.error || '修改失败');
      }
    } catch (error) {
      message.error('修改失败');
    }
  };
  // 打开编辑直连白名单用户弹窗
  const openWhiteListEditModal = (item: UserItem) => {
    setWhiteListEditingItem(item);
    setWhiteListNewUser(item.name);
    setWhiteListNewRemark(item.remark || '');
    setWhiteListEditVisible(true);
  };

  // =================== 禁用logDb名单功能 ===================

  // 获取禁用logDb名单列表（预留接口，待实现）
  const fetchDisabledLogDbList = async () => {
    setDisabledLogDbLoading(true);
    try {
      // 这里使用占位的API路径，实际需要根据后端接口修改
      const response = await fetch(apiUrl + '/disabledUser/get');
      const data = await response.json();
      if (data.result === 100) {
        const list = data.data || [];
        // 确保数据格式正确
        const formattedList = list.map((item) =>
          typeof item === 'string' ? { name: item, remark: '' } : item,
        );
        setDisabledLogDbDataSource(formattedList);
      } else {
        setDisabledLogDbErrText(data.error || '获取数据失败');
      }

      // 同时获取全部禁用状态（预留接口）
      const allDisabledResponse = await fetch(
        apiUrl + '/disabledUser/getAllDisabled',
      );
      const allDisabledData = await allDisabledResponse.json();
      if (allDisabledData.result === 100) {
        setIsAllDisabledLogDb(allDisabledData.data || false);
      } else {
        message.error(allDisabledData.error || '获取全部禁用状态失败');
      }
    } catch (error) {
      setDisabledLogDbErrText('获取数据失败');
      // 接口未实现时展示提示信息
    } finally {
      setDisabledLogDbLoading(false);
    }
  };

  // 处理全部禁用状态变化（预留接口）
  const handleAllDisabledChange = async (checked) => {
    try {
      // 预留的全部禁用接口
      const response = await fetch(apiUrl + '/disabledUser/setAllDisabled', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ isAllDisabled: checked }),
      });
      const data = await response.json();
      if (data.result === 100) {
        setIsAllDisabledLogDb(checked);
        message.success(checked ? '已开启全部禁用' : '已关闭全部禁用');
      } else {
        message.error(data.error || '设置失败');
      }
    } catch (error) {
      message.error('设置失败');
    }
  };

  // 删除禁用logDb名单用户（预留接口，待实现）
  const handleDisabledLogDbDelete = async (name: string) => {
    try {
      const response = await fetch(apiUrl + '/disabledUser/del', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('删除成功');
        fetchDisabledLogDbList(); // 刷新列表
      } else {
        message.error(data.error || '删除失败');
      }
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 新增禁用logDb名单用户（预留接口，待实现）
  const handleDisabledLogDbAdd = async () => {
    if (!disabledLogDbNewUser.trim()) {
      message.warning('用户名不能为空');
      return;
    }

    try {
      const response = await fetch(apiUrl + '/disabledUser/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: disabledLogDbNewUser,
          remark: disabledLogDbNewRemark,
        }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('添加成功');
        setDisabledLogDbAddVisible(false);
        setDisabledLogDbNewUser('');
        setDisabledLogDbNewRemark('');
        fetchDisabledLogDbList(); // 刷新列表
      } else {
        message.error(data.error || '添加失败');
      }
    } catch (error) {
      message.error('添加失败');
    }
  };

  // 修改禁用logDb名单用户备注（预留接口，待实现）
  const handleDisabledLogDbEdit = async () => {
    if (!disabledLogDbEditingItem || !disabledLogDbNewUser.trim()) {
      message.warning('用户名不能为空');
      return;
    }

    try {
      const response = await fetch(apiUrl + '/disabledUser/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: disabledLogDbNewUser,
          remark: disabledLogDbNewRemark,
        }),
      });
      const data = await response.json();
      if (data.result === 100) {
        message.success('修改成功');
        setDisabledLogDbEditVisible(false);
        setDisabledLogDbNewUser('');
        setDisabledLogDbNewRemark('');
        setDisabledLogDbEditingItem(null);
        fetchDisabledLogDbList(); // 刷新列表
      } else {
        message.error(data.error || '修改失败');
      }
    } catch (error) {
      message.error('修改失败');
    }
  };

  // 打开编辑禁用logDb名单用户弹窗
  const openDisabledLogDbEditModal = (item: UserItem) => {
    setDisabledLogDbEditingItem(item);
    setDisabledLogDbNewUser(item.name);
    setDisabledLogDbNewRemark(item.remark || '');
    setDisabledLogDbEditVisible(true);
  };

  useEffect(() => {
    // 根据当前选中的菜单加载对应的数据
    if (currentMenu === 'whiteList') {
      fetchWhiteList();
    } else {
      fetchDisabledLogDbList();
    }
  }, [currentMenu]);

  // 渲染名单内容的通用函数
  const renderListContent = (isWhiteList = true) => {
    const dataSource = isWhiteList
      ? whiteListDataSource
      : disabledLogDbDataSource;
    const loading = isWhiteList ? whiteListLoading : disabledLogDbLoading;
    const addVisible = isWhiteList
      ? whiteListAddVisible
      : disabledLogDbAddVisible;
    const editVisible = isWhiteList
      ? whiteListEditVisible
      : disabledLogDbEditVisible;
    const newUser = isWhiteList ? whiteListNewUser : disabledLogDbNewUser;
    const newRemark = isWhiteList ? whiteListNewRemark : disabledLogDbNewRemark;
    const errText = isWhiteList ? whiteListErrText : disabledLogDbErrText;
    const setAddVisible = isWhiteList
      ? setWhiteListAddVisible
      : setDisabledLogDbAddVisible;
    const setEditVisible = isWhiteList
      ? setWhiteListEditVisible
      : setDisabledLogDbEditVisible;
    const setNewUser = isWhiteList
      ? setWhiteListNewUser
      : setDisabledLogDbNewUser;
    const setNewRemark = isWhiteList
      ? setWhiteListNewRemark
      : setDisabledLogDbNewRemark;
    const handleAdd = isWhiteList ? handleWhiteListAdd : handleDisabledLogDbAdd;
    const handleEdit = isWhiteList
      ? handleWhiteListEdit
      : handleDisabledLogDbEdit;
    const handleDelete = isWhiteList
      ? handleWhiteListDelete
      : handleDisabledLogDbDelete;
    const openEditModal = isWhiteList
      ? openWhiteListEditModal
      : openDisabledLogDbEditModal;
    const modalTitle = isWhiteList ? '添加白名单用户' : '添加禁用logDb用户';
    const editModalTitle = isWhiteList ? '修改白名单用户' : '修改禁用logDb用户';

    return (
      <>
        {/* 对于禁用logDb名单，添加全部禁用选项 */}
        {!isWhiteList && isAdmin && (
          <div
            style={{
              marginBottom: 16,
              padding: 10,
              backgroundColor: '#f0f0f0',
              borderRadius: 6,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontWeight: 'bold' }}>全部禁用：</span>
              <Switch
                checked={isAllDisabledLogDb}
                onChange={handleAllDisabledChange}
                loading={loading}
              />
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
              开启后，所有客户都将禁用logDb功能，名单中的用户设置将被忽略。
            </div>
          </div>
        )}

        <Button
          type="primary"
          onClick={() => setAddVisible(true)}
          style={{ marginBottom: 16 }}
          loading={loading}
        >
          添加用户
        </Button>

        <div>{errText}</div>
        <Space wrap style={{ marginBottom: 16 }}>
          {dataSource.map((item) => (
            <Tooltip key={item.name} title={item.remark || '无备注'}>
              <Tag
                closable
                onClose={(e) => {
                  e.preventDefault(); // 阻止默认关闭行为
                  handleDelete(item.name); // 触发删除流程
                }}
                style={{
                  padding: '8px 15px',
                  borderRadius: 20,
                  background: '#f0f5ff',
                  marginBottom: 8,
                  position: 'relative',
                  paddingRight: '30px',
                }}
              >
                <span style={{ marginRight: '8px' }}>{item.name}</span>
                {item.remark && (
                  <span style={{ fontSize: '12px', color: '#666' }}>
                    ({item.remark})
                  </span>
                )}
                <Button
                  type="text"
                  icon={<EditOutlined />}
                  size="small"
                  style={{
                    position: 'absolute',
                    right: '5px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    padding: '0',
                    minWidth: '20px',
                    height: '20px',
                  }}
                  onClick={() => openEditModal(item)}
                />
              </Tag>
            </Tooltip>
          ))}
        </Space>

        <Modal
          title={modalTitle}
          open={addVisible}
          onCancel={() => {
            setAddVisible(false);
            setNewUser('');
            setNewRemark('');
          }}
          onOk={handleAdd}
        >
          <div style={{ marginBottom: '12px' }}>
            <div
              style={{ marginBottom: '4px', fontSize: '12px', color: '#666' }}
            >
              用户名
            </div>
            <Input
              placeholder="请输入用户名"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              onPressEnter={handleAdd}
            />
          </div>
          <div>
            <div
              style={{ marginBottom: '4px', fontSize: '12px', color: '#666' }}
            >
              备注
            </div>
            <Input
              placeholder="请输入备注（可选）"
              value={newRemark}
              onChange={(e) => setNewRemark(e.target.value)}
              onPressEnter={handleAdd}
            />
          </div>
        </Modal>

        <Modal
          title={editModalTitle}
          open={editVisible}
          onCancel={() => {
            setEditVisible(false);
            setNewUser('');
            setNewRemark('');
          }}
          onOk={handleEdit}
        >
          <div style={{ marginBottom: '12px' }}>
            <div
              style={{ marginBottom: '4px', fontSize: '12px', color: '#666' }}
            >
              用户名
            </div>
            <Input
              placeholder="请输入用户名"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              onPressEnter={handleEdit}
              disabled
            />
          </div>
          <div>
            <div
              style={{ marginBottom: '4px', fontSize: '12px', color: '#666' }}
            >
              备注
            </div>
            <Input
              placeholder="请输入备注（可选）"
              value={newRemark}
              onChange={(e) => setNewRemark(e.target.value)}
              onPressEnter={handleEdit}
            />
          </div>
        </Modal>
      </>
    );
  };

  // 在返回部分的Menu组件中添加版本控制页签
  return (
    <div style={{ padding: 20 }}>
      <Menu
        onClick={handleMenuClick}
        selectedKeys={[currentMenu]}
        mode="horizontal"
        style={{ marginBottom: 20 }}
      >
        <Menu.Item key="whiteList" icon={<AppstoreOutlined />}>
          直连白名单
        </Menu.Item>
        <Menu.Item key="disabledLogDb" icon={<BlockOutlined />}>
          禁用logDb名单
        </Menu.Item>
        {false && (
          <Menu.Item key="versionControl" icon={<CodeOutlined />}>
            版本控制
          </Menu.Item>
        )}
      </Menu>

      {/* 页面功能简介 - 添加版本控制的说明 */}
      <div style={{ marginBottom: 20, fontSize: 12 }}>
        {currentMenu === 'whiteList' && (
          <Alert
            message="直连白名单：名单内的客户在应用初始化时，会自动连入日志后台。  可在线上日志中查看日志。"
            type="info"
          />
        )}
        {currentMenu === 'disabledLogDb' && (
          <Alert
            message="禁用logDb名单：名单内的客户不会引入logDb。"
            type="info"
          />
        )}
        {currentMenu === 'versionControl' && (
          <Alert
            message="版本控制：允许选择应用的版本，并设置版本的生效范围。"
            type="info"
          />
        )}
      </div>

      {/* 根据当前选中的菜单渲染对应的内容 - 添加版本控制内容渲染 */}
      {currentMenu === 'whiteList' && renderListContent(true)}
      {currentMenu === 'disabledLogDb' && renderListContent(false)}
      {currentMenu === 'versionControl' && <VersionControl />}
    </div>
  );
}
