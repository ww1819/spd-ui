const getters = {
  sidebar: state => state.app.sidebar,
  size: state => state.app.size,
  device: state => state.app.device,
  dict: state => state.dict.dict,
  visitedViews: state => state.tagsView.visitedViews,
  cachedViews: state => state.tagsView.cachedViews,
  token: state => state.user.token,
  avatar: state => state.user.avatar,
  name: state => state.user.name,
  nickName: state => state.user.nickName,
  introduction: state => state.user.introduction,
  roles: state => state.user.roles,
  permissions: state => state.user.permissions,
  tenant: state => state.user.tenant,
  userId: state => state.user.userId,
  postIds: state => state.user.postIds,
  messageReminderKeys: state => state.user.messageReminderKeys,
  messageReminderPopupKeys: state => state.user.messageReminderPopupKeys,
  homePageKeys: state => state.user.homePageKeys,
  defaultWarehouseId: state => state.user.defaultWarehouseId,
  defaultDepartmentId: state => state.user.defaultDepartmentId,
  customerId: state => (state.user.tenant && state.user.tenant.customerId) ? state.user.tenant.customerId : '',
  customerName: state => (state.user.tenant && state.user.tenant.customerName) ? state.user.tenant.customerName : '',
  /** 科室导入：衡水市第三人民医院须填 HIS 科室 ID（tenantKey=HS_003 或 customerId 与 TenantEnum.HS_003 一致） */
  departImportRequiresHisDeptId: state => {
    const t = state.user.tenant
    if (!t) return false
    return t.tenantKey === 'HS_003' || t.customerId === 'hengsui-third-001'
  },
  /** 供应商：衡水市第三人民医院须填 HIS 供应商 ID（与 TenantEnum.HS_003 一致） */
  supplierImportRequiresHisId: state => {
    const t = state.user.tenant
    if (!t) return false
    return t.tenantKey === 'HS_003' || t.customerId === 'hengsui-third-001'
  },
  /** 生产厂家：衡水须填 HIS 生产厂家 ID（与 TenantEnum.HS_003 一致） */
  factoryImportRequiresHisId: state => {
    const t = state.user.tenant
    if (!t) return false
    return t.tenantKey === 'HS_003' || t.customerId === 'hengsui-third-001'
  },
  /** 枣强县中医院（tenantKey=ZQ_TCM 或 customerId=zaoqiang-tcm-001） */
  isZqTcmTenant: state => {
    const t = state.user.tenant
    if (!t) return false
    return t.tenantKey === 'ZQ_TCM' || t.customerId === 'zaoqiang-tcm-001'
  },
  permission_routes: state => state.permission.routes,
  topbarRouters:state => state.permission.topbarRouters,
  defaultRoutes:state => state.permission.defaultRoutes,
  sidebarRouters:state => state.permission.sidebarRouters,
}
export default getters
