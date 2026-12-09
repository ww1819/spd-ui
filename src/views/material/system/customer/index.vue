<template>
  <div class="app-container list-page hc-customer-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.customerName"
              placeholder="机构名称"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.customerCode"
              placeholder="简码"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-select
              v-model="queryParams.hcStatus"
              placeholder="机构状态"
              clearable
              class="apply-query-field"
            >
              <el-option
                v-for="dict in dict.type.sys_normal_disable"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['hc:system:customer:list']"
        >新增</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['hc:system:customer:query']"
        >修改</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--danger"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['hc:system:customer:list']"
        >删除</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--danger"
          @click="openFullInitDialog"
          v-hasPermi="['hc:system:customer:initDb']"
        >全库初始化</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="applyMainTable"
        v-loading="loading"
        :data="customerList"
        class="table-compact apply-main-table"
        row-key="customerId"
        :height="mainTableHeight"
        border
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
        <el-table-column label="序号" align="center" type="index" width="60" show-overflow-tooltip resizable />
        <el-table-column label="机构编码" align="center" prop="customerId" min-width="180" show-overflow-tooltip resizable sortable />
        <el-table-column label="机构类型" align="center" prop="tenantKey" width="120" show-overflow-tooltip resizable />
        <el-table-column label="机构名称" align="center" prop="customerName" min-width="160" show-overflow-tooltip resizable sortable />
        <el-table-column label="简码" align="center" prop="customerCode" width="140" show-overflow-tooltip resizable />
        <el-table-column label="社会统一信用代码" align="center" prop="socialCreditCode" min-width="180" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.socialCreditCode || '-' }}</template>
        </el-table-column>
        <el-table-column label="地址" align="center" prop="address" min-width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.address || '-' }}</template>
        </el-table-column>
        <el-table-column label="联系人" align="center" prop="contactName" width="100" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.contactName || '-' }}</template>
        </el-table-column>
        <el-table-column label="联系人电话" align="center" prop="contactPhone" width="130" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ scope.row.contactPhone || '-' }}</template>
        </el-table-column>
        <el-table-column label="机构状态" align="center" width="90" resizable>
          <template slot-scope="scope">
            <el-tag :type="(scope.row.hcStatus || '0') === '0' ? 'success' : 'danger'" size="small">
              {{ (scope.row.hcStatus || '0') === '0' ? '正常' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="计划停用时间" align="center" width="170" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            {{ scope.row.hcPlannedDisableTime ? parseTime(scope.row.hcPlannedDisableTime, '{y}-{m}-{d} {h}:{i}') : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="单价小数位" align="center" width="100" prop="priceDecimalPlaces" resizable />
        <el-table-column label="金额小数位" align="center" width="100" prop="amountDecimalPlaces" resizable />
        <el-table-column label="创建时间" align="center" width="170" show-overflow-tooltip resizable>
          <template slot-scope="scope">{{ parseTime(scope.row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="金额小数位" align="center" width="120" class-name="small-padding fixed-width" resizable>
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="text"
              icon="el-icon-coin"
              style="padding: 0 5px; margin: 0;"
              @click="handleMoneyScale(scope.row)"
              v-hasPermi="['hc:system:customer:query']"
            >金额小数位</el-button>
          </template>
        </el-table-column>
        <el-table-column label="启停用记录" align="center" width="120" class-name="small-padding fixed-width" resizable>
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="text"
              icon="el-icon-document"
              style="padding: 0 5px; margin: 0;"
              @click="handleStatusLog(scope.row)"
              v-hasPermi="['hc:system:customer:query']"
            >启停用记录</el-button>
          </template>
        </el-table-column>
        <el-table-column label="清理" align="center" width="120" class-name="small-padding fixed-width" resizable>
          <template slot-scope="scope">
            <el-button
              size="mini"
              type="text"
              class="text-danger"
              icon="el-icon-remove-outline"
              style="padding: 0 5px; margin: 0;"
              @click="handlePurgeHc(scope.row)"
            >清理耗材数据</el-button>
          </template>
        </el-table-column>
        <!-- 不用 el-table fixed，改用页面 sticky（apply-action-col），避免固定列空白 -->
        <el-table-column
          label="操作"
          align="center"
          header-align="center"
          width="120"
          class-name="apply-action-col small-padding fixed-width"
        >
          <template slot-scope="scope">
            <span class="hc-customer-action-btns">
              <el-button size="mini" type="text" icon="el-icon-s-operation" @click="handleAssignMenu(scope.row)">授权</el-button>
            </span>
          </template>
        </el-table-column>
      </el-table>

      <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
        <div class="pagination-summary" />
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="getList"
        />
      </div>
    </div>

    <HcCustomerEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
    <HcCustomerStatusDialog v-if="openStatus" />
    <HcCustomerLogDialog v-if="openLog" />
    <HcCustomerFullInitDialog v-if="openFullInit" />
    <HcCustomerMenuDialog v-if="openMenu" />
    <HcCustomerMoneyScaleDialog v-if="openMoneyScale" />
  </div>
</template>

<script>
import { addCustomer, delCustomer, getTenantEnumList, listHcCustomers, getHcCustomer, updateHcCustomer, changeHcStatus, getCustomerStatusLogs, getCustomerPeriodLogs, treeselectHcMenu, getHcCustomerMenuIds, saveHcCustomerMenus, initFullDatabase, purgeConsumablesData, submitMoneyScale, approveMoneyScale, rejectMoneyScale, listMoneyScaleAudits } from '@/api/material/customer'
import { toMenuIdNumbers } from '@/utils/menuAuthUtils'
import { getMaterialPinyinInitials } from '@/utils/materialSearch'

export default {
  name: 'HcCustomer',
  components: {
    HcCustomerEditDialog: () => import('./components/HcCustomerEditDialog'),
    HcCustomerStatusDialog: () => import('./components/HcCustomerStatusDialog'),
    HcCustomerLogDialog: () => import('./components/HcCustomerLogDialog'),
    HcCustomerFullInitDialog: () => import('./components/HcCustomerFullInitDialog'),
    HcCustomerMenuDialog: () => import('./components/HcCustomerMenuDialog'),
    HcCustomerMoneyScaleDialog: () => import('./components/HcCustomerMoneyScaleDialog')
  },
  dicts: ['sys_normal_disable'],
  data() {
    return {
      loading: true,
      ids: [],
      single: true,
      multiple: true,
      showSearch: true,
      mainTableHeight: 400,
      total: 0,
      customerList: [],
      title: '',
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      openMenu: false,
      openStatus: false,
      openLog: false,
      openMoneyScale: false,
      moneyScaleForm: {
        customerId: '',
        customerName: '',
        currentPrice: 3,
        currentAmount: 3,
        currentRoundMode: 'HALF_UP',
        priceDecimalPlaces: 3,
        amountDecimalPlaces: 3,
        moneyRoundMode: 'HALF_UP',
        applyRemark: ''
      },
      moneyScaleAuditList: [],
      statusForm: { customerId: '', customerName: '', status: '0', statusChangeReason: '' },
      statusRules: { statusChangeReason: [{ required: true, validator: (r, v, cb) => { if (!v || !String(v).trim()) cb(new Error('请输入原因')); else cb(); }, trigger: 'blur' }] },
      statusDialogTitle: '启停用客户',
      logForm: { customerId: '', customerName: '' },
      activeLogTab: 'statusLog',
      statusLogList: [],
      periodLogList: [],
      menuOptions: [],
      menuExpand: false,
      menuParentChildLinked: true,
      menuExistingIds: [],
      menuSelectedIds: [],
      menuForm: { customerId: '', customerName: '' },
      openFullInit: false,
      fullInitTokenInput: '',
      FULL_INIT_TOKEN: 'CONFIRM_PURGE_ALL_TENANT_DATA',
      queryParams: { pageNum: 1, pageSize: 10, customerName: undefined, customerCode: undefined, hcStatus: undefined },
      tenantEnumList: [],
      form: {},
      pickerOptions: { disabledDate(time) { return time.getTime() < Date.now() - 8.64e7 } },
      rules: {
        customerName: [{ required: true, message: '机构名称不能为空', trigger: 'blur' }],
        tenantKey: [{ required: true, validator: (r, v, cb) => { if (this.form.customerId) return cb(); if (!v || !String(v).trim()) cb(new Error('请选择机构类型')); else cb(); }, trigger: 'change' }],
        hcStatus: [{ required: true, message: '请选择状态', trigger: 'change' }]
      }
    }
  },
  computed: {
    selectedTenantEnum() {
      if (!this.form.tenantKey || !this.tenantEnumList.length) return null
      return this.tenantEnumList.find(t => t.name === this.form.tenantKey) || null
    },
    /** 衡水三院/枣强等：固定枚举 customerId；DEFAULT 等按名称生成 */
    isExclusiveTenantBinding() {
      const t = this.selectedTenantEnum
      return !!(t && t.exclusiveCustomerBinding)
    },
    previewCustomerId() {
      if (this.isExclusiveTenantBinding && this.selectedTenantEnum) {
        return this.selectedTenantEnum.customerId || ''
      }
      const initials = getMaterialPinyinInitials(this.form.customerName || '')
      // 预览默认 -01；实际落库由后端查重后叠加 -02…
      return initials ? (String(initials).toLowerCase() + '-01') : ''
    }
  },
  watch: {
    showSearch() {
      this.scheduleLayoutRefresh()
    },
    total() {
      this.scheduleLayoutRefresh()
    }
  },
  created() {
    this.getList()
    getTenantEnumList().then(res => { this.tenantEnumList = res.data || [] }).catch(() => { this.tenantEnumList = [] })
  },
  mounted() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
    this.scheduleLayoutRefresh()
    window.addEventListener('resize', this.onWindowResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onWindowResize)
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/HcCustomerEditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },

    onWindowResize() {
      this.updateMainTableHeight()
    },
    scheduleLayoutRefresh() {
      const run = () => this.updateMainTableHeight()
      this.$nextTick(() => {
        run()
        requestAnimationFrame(() => {
          run()
          ;[50, 120, 300].forEach((ms) => setTimeout(run, ms))
        })
      })
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel
      const pagWrap = this.$refs.paginationWrap
      if (!panel || !panel.getBoundingClientRect) return
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height
      if (!panelH) return
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8
      const next = Math.floor(panelH - pagH)
      const height = Math.max(200, next)
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable
        if (table && table.doLayout) table.doLayout()
      })
    },
    getList() {
      this.loading = true
      listHcCustomers({ ...this.queryParams }).then(res => {
        this.customerList = res.rows || []
        this.total = res.total || 0
        this.loading = false
        this.scheduleLayoutRefresh()
      }).catch(() => { this.loading = false })
    },
    cancel() { this.open = false; this.resetForm('form'); this.form = {} },
    reset() {
      this.form = {
        customerId: undefined,
        customerName: undefined,
        customerCode: undefined,
        socialCreditCode: undefined,
        address: undefined,
        contactName: undefined,
        contactPhone: undefined,
        tenantKey: 'DEFAULT',
        status: '0',
        hcStatus: '0',
        hcPlannedDisableTime: undefined,
        remark: undefined
      }
      this.resetForm('form')
      this.onTenantKeyChange(this.form.tenantKey)
    },
    onTenantKeyChange(val) {
      const item = this.tenantEnumList.find(t => t.name === val)
      if (!item) return
      if (item.exclusiveCustomerBinding) {
        this.form.customerCode = item.customerCode
      } else {
        this.syncCodeFromName()
      }
    },
    onCustomerNameInput() {
      if (!this.form.customerId && !this.isExclusiveTenantBinding) {
        this.syncCodeFromName()
      }
    },
    syncCodeFromName() {
      const initials = getMaterialPinyinInitials(this.form.customerName || '')
      this.form.customerCode = initials || undefined
    },
    handleAdd() { this.reset(); this.showEditDialog(); this.title = '新增机构' },
    handleUpdate(row) {
      this.reset()
      const id = (row && row.customerId) || this.ids[0]
      getHcCustomer(id).then(res => {
        const data = res.data || {}
        this.form = {
          ...data,
          hcStatus: data.hcStatus != null && data.hcStatus !== '' ? String(data.hcStatus) : '0'
        }
        this.showEditDialog()
        this.title = '修改机构'
      })
    },
    submitForm() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        if (this.form.customerId) {
          updateHcCustomer({
            customerId: this.form.customerId,
            customerName: this.form.customerName,
            remark: this.form.remark,
            hcStatus: this.form.hcStatus,
            hcPlannedDisableTime: this.form.hcPlannedDisableTime,
            socialCreditCode: this.form.socialCreditCode,
            address: this.form.address,
            contactName: this.form.contactName,
            contactPhone: this.form.contactPhone
          }).then(() => { this.$modal.msgSuccess('修改成功'); this.open = false; this.getList() })
        } else {
          addCustomer(this.form).then(res => {
            const data = (res && res.data) || {}
            const userName = data.adminUserName || 'aspt_01'
            const pwd = data.initPassword || 'a123456'
            const tip = data.message || ('新增成功。管理员账号 ' + userName + '，初始密码：' + pwd)
            this.$modal.msgSuccess(tip)
            this.open = false
            this.getList()
          })
        }
      })
    },
    handleDelete(row) {
      const ids = row && row.customerId ? [row.customerId] : this.ids
      this.$modal.confirm('确认删除所选机构？仅无业务/基础档案的空机构可删；衡水三院等已有数据的机构不可删。').then(() => delCustomer(ids[0])).then(() => { this.getList(); this.$modal.msgSuccess('删除成功') }).catch(() => {})
    },
    handleSelectionChange(selection) { this.ids = selection.map(item => item.customerId); this.single = selection.length !== 1; this.multiple = !selection.length },
    handleQuery() { this.queryParams.pageNum = 1; this.getList() },
    resetQuery() {
      this.queryParams = { pageNum: 1, pageSize: this.queryParams.pageSize || 10, customerName: undefined, customerCode: undefined, hcStatus: undefined }
      this.resetForm('queryForm')
      this.handleQuery()
    },
    collectCustomerMenuTreeIds(nodes, acc) {
      const set = acc || new Set()
      if (!nodes || !nodes.length) return set
      nodes.forEach(n => {
        const id = n.menuId != null ? n.menuId : n.id
        if (id != null && id !== '') set.add(String(id))
        if (n.children && n.children.length) this.collectCustomerMenuTreeIds(n.children, set)
      })
      return set
    },
    handleAssignMenu(row) {
      this.menuForm = { customerId: row.customerId, customerName: row.customerName }
      this.openMenu = true
      this.menuOptions = []
      this.menuSelectedIds = []
      const customerId = row.customerId != null ? String(row.customerId) : ''
      Promise.all([treeselectHcMenu(), getHcCustomerMenuIds(customerId)]).then(([treeRes, idsRes]) => {
        const rawTree = treeRes.data || []
        this.menuOptions = this.mapTreeToMenuKeys(rawTree)
        const ids = idsRes.data || []
        const allowed = this.collectCustomerMenuTreeIds(this.menuOptions)
        const filtered = ids.map(String).filter(id => allowed.has(id))
        this.menuExistingIds = filtered.slice()
        // vue-treeselect multiple：id 与 options 中 id 类型需一致（Number）
        this.menuSelectedIds = toMenuIdNumbers(filtered)
      })
    },
    mapTreeToMenuKeys(nodes) {
      if (!nodes || !nodes.length) return []
      return nodes.map(n => {
        const menuId = n.id != null ? n.id : n.menuId
        let menuName = n.label != null ? n.label : n.menuName
        // 兼容脏数据：纯数字菜单名在授权树里像「未归类」节点
        if (menuName == null || menuName === '' || /^\d+$/.test(String(menuName))) {
          menuName = (n.remark && !/^\d+$/.test(String(n.remark)))
            ? n.remark
            : (`未命名菜单(${menuId != null ? menuId : '-'})`)
        }
        return {
          menuId,
          menuName,
          children: n.children && n.children.length ? this.mapTreeToMenuKeys(n.children) : undefined
        }
      })
    },
    collectAllMenuIds(nodes, acc) {
      const list = acc || []
      if (!nodes || !nodes.length) return list
      nodes.forEach(n => {
        const id = n.menuId != null ? n.menuId : n.id
        if (id != null && id !== '') list.push(id)
        if (n.children && n.children.length) this.collectAllMenuIds(n.children, list)
      })
      return list
    },
    handleMenuSelectAll(v) {
      if (v) this.menuSelectedIds = toMenuIdNumbers(this.collectAllMenuIds(this.menuOptions))
      else this.menuSelectedIds = []
    },
    handleChangeStatus(row, status) {
      this.statusForm = { customerId: row.customerId, customerName: row.customerName, status: status, statusChangeReason: '' }
      this.statusDialogTitle = status === '0' ? '启用客户' : '停用客户'
      this.openStatus = true
      this.$nextTick(() => this.$refs.statusForm && this.$refs.statusForm.clearValidate())
    },
    submitStatusForm() {
      this.$refs.statusForm.validate(valid => {
        if (!valid) return
        changeHcStatus(this.statusForm).then(() => { this.$modal.msgSuccess('操作成功'); this.openStatus = false; this.getList() })
      })
    },
    handleStatusLog(row) {
      this.logForm = { customerId: row.customerId, customerName: row.customerName }
      this.activeLogTab = 'statusLog'
      this.openLog = true
      this.statusLogList = []
      this.periodLogList = []
      getCustomerStatusLogs(row.customerId).then(res => { this.statusLogList = res.data || [] })
      getCustomerPeriodLogs(row.customerId).then(res => { this.periodLogList = res.data || [] })
    },
    openFullInitDialog() {
      this.fullInitTokenInput = ''
      this.openFullInit = true
    },
    submitFullInit() {
      if (this.fullInitTokenInput !== this.FULL_INIT_TOKEN) {
        this.$modal.msgError('口令不正确')
        return
      }
      initFullDatabase(this.fullInitTokenInput).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '已提交全库初始化')
        this.openFullInit = false
        this.fullInitTokenInput = ''
      }).catch(() => {})
    },
    handlePurgeHc(row) {
      const name = row.customerName || row.customerId
      this.$modal.confirm('确认物理删除租户「' + name + '」下全部耗材业务数据（含该租户用户，不删除客户主档）？此操作不可恢复。').then(() => purgeConsumablesData(row.customerId)).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '清理完成')
        this.getList()
      }).catch(() => {})
    },
    submitMenuForm() {
      const menuIds = (this.menuSelectedIds || []).map(String)
      saveHcCustomerMenus(this.menuForm.customerId, menuIds).then(() => { this.$modal.msgSuccess('授权成功'); this.openMenu = false })
    },
    handleMoneyScale(row) {
      this.moneyScaleForm = {
        customerId: row.customerId,
        customerName: row.customerName,
        currentPrice: row.priceDecimalPlaces != null ? row.priceDecimalPlaces : 3,
        currentAmount: row.amountDecimalPlaces != null ? row.amountDecimalPlaces : 3,
        currentRoundMode: row.moneyRoundMode || 'HALF_UP',
        priceDecimalPlaces: row.priceDecimalPlaces != null ? row.priceDecimalPlaces : 3,
        amountDecimalPlaces: row.amountDecimalPlaces != null ? row.amountDecimalPlaces : 3,
        moneyRoundMode: row.moneyRoundMode || 'HALF_UP',
        applyRemark: ''
      }
      this.openMoneyScale = true
    },
    loadMoneyScaleAudits() {
      if (!this.moneyScaleForm.customerId) return
      listMoneyScaleAudits(this.moneyScaleForm.customerId).then(res => {
        this.moneyScaleAuditList = res.data || []
      }).catch(() => { this.moneyScaleAuditList = [] })
    },
    submitMoneyScaleForm() {
      const f = this.moneyScaleForm
      if (f.priceDecimalPlaces == null || f.amountDecimalPlaces == null) {
        this.$modal.msgError('请填写单价/金额小数位')
        return
      }
      submitMoneyScale(f.customerId, {
        priceDecimalPlaces: f.priceDecimalPlaces,
        amountDecimalPlaces: f.amountDecimalPlaces,
        moneyRoundMode: f.moneyRoundMode || 'HALF_UP',
        applyRemark: f.applyRemark
      }).then(() => {
        this.$modal.msgSuccess('已提交审核')
        this.loadMoneyScaleAudits()
        this.getList()
      })
    },
    approveMoneyScaleRow(row) {
      this.$modal.confirm('确认通过该金额小数位申请？（允许自审，通过后租户需重新登录生效）').then(() => {
        return approveMoneyScale(row.auditId, '审核通过')
      }).then(() => {
        this.$modal.msgSuccess('已通过')
        this.loadMoneyScaleAudits()
        this.getList()
      }).catch(() => {})
    },
    rejectMoneyScaleRow(row) {
      this.$prompt('请输入驳回原因', '驳回', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputPattern: /\S+/,
        inputErrorMessage: '驳回原因不能为空'
      }).then(({ value }) => rejectMoneyScale(row.auditId, value)).then(() => {
        this.$modal.msgSuccess('已驳回')
        this.loadMoneyScaleAudits()
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.text-danger { color: #f56c6c; }
.hc-customer-action-btns {
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.hc-customer-action-btns .el-button {
  padding: 0 4px;
  margin: 0;
}
</style>

<style>
/* 覆盖 sticky 列内按钮可点、单元格不裁切 */
.app-container.hc-customer-page .apply-main-table td.apply-action-col .cell {
  overflow: visible;
  white-space: nowrap;
}
</style>
