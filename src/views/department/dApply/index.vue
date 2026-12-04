<template>
  <div class="app-container list-page d-apply-page" :class="{ 'is-modal-open': open || historyRefDialogVisible, 'is-select-filter-open': DialogComponentShow && selectTarget === 'apply' }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.applyBillNo"
              placeholder="单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment v-model="queryParams.departmentId" field-placeholder="科室" />
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-date-picker
                v-model="queryParams.beginDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item prop="applyBillStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.applyBillStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
                <el-option v-for="dict in dict.type.biz_status.filter(item => item.value == '1' || item.value == '2' || item.value == 1 || item.value == 2)"
                           :key="dict.value"
                           :label="dict.label"
                           :value="dict.value"
                />
              </el-select>
            </el-form-item>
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
          v-hasPermi="['department:dApply:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['department:dApply:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="applyList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="apply-index-col" />
      <el-table-column label="单号" align="center" prop="applyBillNo" width="180" show-overflow-tooltip resizable sortable class-name="apply-col-billno">
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.applyBillNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="制单日期" align="center" prop="createTime" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="科室" align="center" prop="department.name" width="120" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'department.name')" />
      <el-table-column label="金额" align="center" prop="totalAmount" width="120" show-overflow-tooltip resizable sortable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount && parseFloat(scope.row.totalAmount) > 0">¥{{ scope.row.totalAmount | formatCurrency }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="制单人" align="center" prop="createrNmae" width="100" show-overflow-tooltip resizable sortable />
      <el-table-column label="申请状态" align="center" prop="applyBillStatus" width="100" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.applyBillStatus"/>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" prop="auditPersonName" width="100" show-overflow-tooltip resizable sortable />
      <el-table-column label="审核日期" align="center" prop="auditDate" width="180" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="驳回原因" align="center" prop="rejectReason" width="150" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ scope.row.rejectReason || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" width="150" show-overflow-tooltip resizable sortable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="230">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-view"
              @click="handleView(scope.row)"
              v-if="scope.row.applyBillStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >查看</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-download"
              @click="handleExportRowDetail(scope.row)"
              v-hasPermi="['department:dApply:export']"
              style="padding: 0 5px; margin: 0;"
            >导出明细</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['department:dApply:edit']"
              v-if="scope.row.applyBillStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['department:dApply:remove']"
              v-if="scope.row.applyBillStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div
      class="apply-pagination-wrap apply-pager-bar"
      ref="paginationWrap"
      style="padding: 6px 14px; margin: 0; box-sizing: border-box;"
    >
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>
        <span class="summary-text">总金额:</span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额:</span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset；key 用于弹窗内新增单据原地重挂 -->
    <DApplyEditDialog
      v-if="editDialogMounted"
      v-show="open"
      :key="editDialogKey"
    />
    <DApplyTemplateDialog v-if="templateDialogVisible" />
    <DApplyRenameTemplateDialog v-if="renameTemplateDialogVisible" />
    <DApplyNewTemplateNameDialog v-if="newTemplateNameDialogVisible" />
    <DApplyOutboundRefDialog v-if="outboundRefDialogVisible" />
    <DApplyHistoryRefDialog v-if="historyRefDialogVisible" />

    <SelectInventory
      v-if="DialogComponentShow && selectTarget === 'template'"
      :DialogComponentShow="DialogComponentShow"
      :warehouseValue="currentSelectWarehouseValue"
      @closeDialog="closeDialog"
      @selectData="selectData"
    />
  </div>
</template>

<script>
import { listApply, getApply, delApply, addApply, updateApply } from "@/api/department/apply";
import { listApplyTemplate, getApplyTemplate, addApplyTemplate, updateApplyTemplate, deleteApplyTemplate } from "@/api/department/applyTemplate";
import { listDeptApplyAvailableStock } from "@/api/warehouse/inventory";
import { pinyin } from 'pinyin-pro';
import { normalizeMaterialSearchKeyword } from '@/utils/materialSearch';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import SelectInventory from '@/components/SelectModel/SelectInventory';
import { assertMinPackageQtyOnSave } from '@/utils/minPackageQty';
import { parseTime } from '@/utils/ruoyi';

function buildDefaultDateRange() {
  const today = new Date();
  const endDate = parseTime(today, '{y}-{m}-{d}') + ' 23:59:59';
  const begin = new Date(today);
  begin.setDate(begin.getDate() - 5);
  const beginDate = parseTime(begin, '{y}-{m}-{d}') + ' 00:00:00';
  return { beginDate, endDate };
}

export default {
  // 须与菜单 path「dApply」生成的路由 name「DApply」一致，否则 keep-alive 不缓存，顶部切页后操作状态丢失
  name: "DApply",
  dicts: ['biz_status','way_status'],
  components: {
    SelectDepartment,
    SelectInventory,
    DApplyEditDialog: () => import('./components/DApplyEditDialog'),
    DApplyTemplateDialog: () => import('./components/DApplyTemplateDialog'),
    DApplyRenameTemplateDialog: () => import('./components/DApplyRenameTemplateDialog'),
    DApplyNewTemplateNameDialog: () => import('./components/DApplyNewTemplateNameDialog'),
    DApplyOutboundRefDialog: () => import('./components/DApplyOutboundRefDialog'),
    DApplyHistoryRefDialog: () => import('./components/DApplyHistoryRefDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: false, // A2：延后拉数前勿卡住转圈
      DialogComponentShow: false,
      warehouseValue: "",
      /** 库存选择弹窗：当前用于哪个表单（apply=科室申领明细，template=新增制单模板明细） */
      selectTarget: 'apply',
      /** 制单模板选库存明细时传入的仓库 */
      currentSelectWarehouseValue: '',
      /** 新增制单模板弹窗：搜索条件（首字母+模糊） */
      addTemplateDialogVisible: false,
      addTemplateForm: { materialKeyword: '', materialModel: '', warehouseName: '', speciSearch: '' },
      /** 可用库存（耗材+仓库）列表，含库存为 0 */
      addTemplateMaterialList: [],
      addTemplateTotal: 0,
      addTemplateLoading: false,
      checkedAddTemplateEntry: [],
      /** 新增制单模板-明细分页（服务端分页） */
      addTemplateDetailPageNum: 1,
      addTemplateDetailPageSize: 10,
      /** 往当前模板插入明细：明细表高度（对齐 RK-添加明细 filterTableHeight） */
      addTemplateTableHeight: 400,
      /** 跨页勾选：pickKey(materialId__warehouseId) -> row */
      addTemplateSelectedMap: {},
      addTemplateSelectedIds: [],
      addTemplateRules: {},
      // 选中数组
      ids: [],
      // 子表选中数据
      checkedBasApplyEntry: [],
      detailSelectedRowMap: {},
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      mainTableHeight: 400,
      /** 弹窗明细表实测高度（px）；按 table-wrapper 剩余空间铺满，避免合计被裁 */
      detailTableHeightPx: null,
      selectedRowMap: {},
      // 总条数
      total: 0,
      totalInfo: { totalAmt: 0 },
      // 科室申领表格数据
      applyList: [],
      selectRow: [],
      // 科室申领明细表格数据
      basApplyEntryList: [],
      // 合计数量
      totalQty: 0,
      // 合计金额
      totalAmount: 0,
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      /** 弹窗实例 key：新增单据时原地重挂，避免仍停在「查看科室申领」 */
      editDialogKey: 0,
      // 引用模板弹窗（制单模板，非打印设置）
      templateDialogVisible: false,
      templateNameSearch: '',
      printTemplateList: [],
      selectedTemplate: null,
      templateDetailList: [],
      /** 引用模板-明细分页 */
      templateDetailPageNum: 1,
      templateDetailPageSize: 10,
      /** 双击模板：修改名称小窗 */
      renameTemplateDialogVisible: false,
      renameTemplateItem: null,
      renameTemplateName: '',
      /** 未选模板时新增：维护模板名称小窗 */
      newTemplateNameDialogVisible: false,
      newTemplateName: '',
      /** 维护模板名称弹窗用途：new=新建空模板；saveAs=当前申领明细另存为模板 */
      templateNameDialogMode: 'new',
      /** 新增制单模板弹窗是否为“往当前模板插入明细”模式（仅追加到 templateDetailList，不新建模板） */
      addTemplateAppendMode: false,
      /** 引用模板-右侧明细表勾选的行（用于中间删除按钮删除明细） */
      templateDetailSelection: [],
      /** 引用模板-右侧明细表高度（用于固定表头，表格内部滚动） */
      templateDetailTableHeight: 280,
      /** 引用模板-明细排序：prop + order(ascending|descending|null) */
      templateDetailSortProp: '',
      templateDetailSortOrder: null,
      /** 引用模板后的列配置（供打印等使用） */
      columnList: [],
      //是否显示
      action: true,
      // 新增明细后静默自动保存
      applyAutoSaveTimer: null,
      applyDraftSaving: false,
      /** 查看关联出库单弹窗 */
      outboundRefDialogVisible: false,
      /** null=整单全部明细；有值=仅该 bas_apply_entry.id */
      outboundRefFilterEntryId: null,
      /** 引用历史单据弹窗 */
      historyRefDialogVisible: false,
      historyRefLoading: false,
      historyRefDetailLoading: false,
      historyRefBillList: [],
      historyRefTotal: 0,
      historyRefDetailList: [],
      historyRefDetailSelection: [],
      selectedHistoryRefBill: null,
      historyRefTableHeight: 420,
      historyRefQuery: {
        pageNum: 1,
        pageSize: 10,
        applyBillNo: null,
        applyBillStatus: '2',
        beginDate: null,
        endDate: null,
        billType: 1
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        applyBillNo: null,
        ...buildDefaultDateRange(),
        departmentId: null,
        userId: null,
        applyBillStatus: null,
        billType: 1, // 只查询申领单类型，排除转科申请（billType=3）
        orderByColumn: 'create_time',
        isAsc: 'desc',
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        departmentId: [
          { required: true, message: "科室不能为空", trigger: "change" }
        ],
      }
    };
  },
  computed: {
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    pageTotalAmtFormatted() {
      const list = this.applyList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 引用模板明细默认排序（供 el-table default-sort） */
    templateDetailDefaultSort() {
      if (!this.templateDetailSortProp || !this.templateDetailSortOrder) {
        return {};
      }
      return { prop: this.templateDetailSortProp, order: this.templateDetailSortOrder };
    },
    /** 引用模板-当前页的明细列表（先全量排序再前端分页） */
    templateDetailPageList() {
      if (!this.templateDetailList || this.templateDetailList.length === 0) {
        return [];
      }
      let list = this.templateDetailList.slice();
      const prop = this.templateDetailSortProp;
      const order = this.templateDetailSortOrder;
      if (prop && (order === 'ascending' || order === 'descending')) {
        const path = prop;
        list.sort((a, b) => {
          const cmp = this.sortByNested(a, b, path);
          return order === 'ascending' ? cmp : -cmp;
        });
      }
      const start = (this.templateDetailPageNum - 1) * this.templateDetailPageSize;
      return list.slice(start, start + this.templateDetailPageSize);
    },
    /** 新增制单模板-当前页明细（服务端分页：可用库存耗材+仓库） */
    addTemplateDetailPageList() {
      return this.addTemplateMaterialList || [];
    },
    /** 兼容旧过滤名：跨页勾选全集 */
    addTemplateFilteredList() {
      return Object.values(this.addTemplateSelectedMap || {});
    },
    /** 弹窗明细表高度：优先用实测值铺满剩余区域（与采购计划/汇总申购一致） */
    detailTableHeight() {
      if (this.detailTableHeightPx != null && this.detailTableHeightPx > 0) {
        return this.detailTableHeightPx;
      }
      return 'max(240px, calc(100vh - 360px))';
    },
    /** 已有明细、修改模式或正在选库存时锁定科室 */
    isDeptLocked() {
      return this.DialogComponentShow
        || (this.basApplyEntryList && this.basApplyEntryList.length > 0)
        || !!(this.form && this.form.id);
    },
    /** 制单人：已保存单据显示后端姓名；新增显示当前登录用户姓名（nickName），不显示账号 */
    creatorDisplayName() {
      const n = this.form && this.form.createrNmae;
      if (n) {
        return n;
      }
      if (!this.form || !this.form.id) {
        const u = this.$store.state.user || {};
        return u.nickName || u.name || '';
      }
      return '—';
    },
    /** 弹窗顶部金额（与明细合计一致） */
    headerAmountText() {
      const v = this.totalAmount != null && this.totalAmount !== ''
        ? this.totalAmount
        : (this.form && this.form.totalAmount);
      if (typeof this.formatAmount === 'function') {
        return this.formatAmount(v, '0');
      }
      const n = Number(v);
      return Number.isFinite(n) ? n.toFixed(2) : '0';
    },
    /** 审核人显示名 */
    auditorDisplayName() {
      const n = this.form && this.form.auditPersonName;
      if (n) {
        return n;
      }
      const p = this.form && this.form.auditPerson;
      if (p) {
        return p.nickName || p.userName || '—';
      }
      return '—';
    },
    /** 审核日期显示 */
    auditorDateText() {
      if (!this.form || !this.form.auditDate) {
        return '—';
      }
      return this.parseTime(this.form.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') || '—';
    },
    /** 关联出库一览（可按申领明细行过滤） */
    filteredOutboundRefList() {
      const list = (this.form && this.form.outboundRefList) || [];
      const eid = this.outboundRefFilterEntryId;
      if (eid == null || eid === '') {
        return list;
      }
      return list.filter(r => r.basApplyEntryId == eid);
    }
  },
  watch: {
    open(val) {
      if (val) {
        this.detailTableHeightPx = null;
        this.scheduleDetailTableHeightRefresh();
        this.scheduleSyncDetailTableSticky();
      } else {
        this.detailTableHeightPx = null;
      }
    },
    basApplyEntryList() {
      if (this.open) {
        this.scheduleDetailTableHeightRefresh();
        this.scheduleSyncDetailTableSticky();
      }
    },
    templateDialogVisible(val) {
      if (val) {
        this.$nextTick(() => {
          setTimeout(() => this.calcTemplateDetailTableHeight(), 120);
        });
      }
    },
    addTemplateDetailPageList: {
      handler(list) {
        if (!this.addTemplateDialogVisible || !list || !this.$refs.addTemplateEntryTable) return
        this.$nextTick(() => {
          list.forEach(row => {
            const key = this.getAddTemplateRowKey(row)
            this.$refs.addTemplateEntryTable.toggleRowSelection(row, !!(key && this.addTemplateSelectedMap[key]))
          })
          this.calcAddTemplateTableHeight()
        })
      },
      deep: true
    },
    addTemplateDialogVisible(val) {
      if (val) {
        this.$nextTick(() => {
          setTimeout(() => this.calcAddTemplateTableHeight(), 120)
        })
      }
    },
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    '$store.state.app.sidebarNavTick'(nav) {
      this.handleSidebarNavTick(nav);
    },
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    const that = this;
    this._templateDetailTableResize = () => {
      if (that.templateDialogVisible) that.calcTemplateDetailTableHeight();
    };
    window.addEventListener('resize', this._templateDetailTableResize);
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList();
          this.prefetchEditDialog();
      });
    });
  },
  activated() {
    this.scheduleApplyLayoutRefresh();
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
    if (this._templateDetailTableResize) window.removeEventListener('resize', this._templateDetailTableResize);
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/DApplyEditDialog').catch(() => {});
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

    onApplyWindowResize() {
      this.updateMainTableHeight();
      if (this.open) {
        this.scheduleDetailTableHeightRefresh();
      }
    },
    scheduleApplyLayoutRefresh() {
      const run = () => this.updateMainTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 300].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    /** 按弹窗明细区剩余高度铺满，消除按钮与明细过大间隙、合计被裁 */
    scheduleDetailTableHeightRefresh() {
      const run = () => {
        this.updateDetailTableHeight();
        this.layoutDetailTable();
      };
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 280].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    updateDetailTableHeight() {
      if (!this.open) return;
      const root = this.$el && this.$el.querySelector
        ? this.$el.querySelector('.local-modal-content.apply-modal-root-content')
        : null;
      const wrap = root && root.querySelector('.apply-modal-table-panel .table-wrapper');
      if (!wrap || !wrap.getBoundingClientRect) return;
      const h = Math.floor(wrap.clientHeight || wrap.getBoundingClientRect().height || 0);
      if (!h) return;
      const next = Math.max(240, h);
      if (this.detailTableHeightPx == null || Math.abs(this.detailTableHeightPx - next) >= 2) {
        this.detailTableHeightPx = next;
      }
    },
    layoutDetailTable() {
      const run = () => {
        const table = this.$refs.basApplyEntry;
        if (table && table.doLayout) {
          table.doLayout();
        }
      };
      this.$nextTick(() => {
        run();
        requestAnimationFrame(run);
        [50, 120, 300].forEach((ms) => setTimeout(run, ms));
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 48);
      const next = Math.floor(panelH - pagH);
      const height = Math.max(200, next);
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) {
          table.doLayout();
        }
        this.$nextTick(() => {
          this.syncApplyTableSticky();
          requestAnimationFrame(() => this.syncApplyTableSticky());
        });
      });
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--apply-v-scrollbar', `${sw}px`);
    },
    /** 明细表操作列 sticky：按纵向滚动条宽度校正表头 right */
    syncDetailTableSticky() {
      const table = this.$refs.basApplyEntry;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--apply-detail-v-scrollbar', `${sw}px`);
      if (typeof table.doLayout === 'function') {
        table.doLayout();
      }
    },
    scheduleSyncDetailTableSticky() {
      this.$nextTick(() => {
        this.syncDetailTableSticky();
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => this.syncDetailTableSticky());
        }
        ;[50, 120, 300].forEach(ms => setTimeout(() => this.syncDetailTableSticky(), ms));
      });
    },
    normalizeRoutePath(path) {
      if (!path) {
        return '';
      }
      const normalized = String(path).replace(/\\/g, '/');
      if (normalized.length > 1 && normalized.endsWith('/')) {
        return normalized.slice(0, -1);
      }
      return normalized;
    },
    isCurrentPagePath(navPath) {
      return this.normalizeRoutePath(navPath) === this.normalizeRoutePath(this.$route.path);
    },
    handleSidebarNavTick(nav) {
      if (!nav || !this.isCurrentPagePath(nav.path)) {
        return;
      }
      if (nav.tick === this._lastSidebarNavTick) {
        return;
      }
      this._lastSidebarNavTick = nav.tick;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    /** 嵌套字段排序：按 path 如 'department.name' 取值后比较 */
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return '';
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        return v != null ? String(v) : '';
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    /** 数值字段排序（单价等） */
    sortByNestedNumber(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return NaN;
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        const n = Number(v);
        return isNaN(n) ? NaN : n;
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return -1;
      if (isNaN(vb)) return 1;
      return va - vb;
    },
    applyMainRowClassName({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.applyList || !this.applyList.length) {
        return;
      }
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) {
        return;
      }
      this.applyList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    /** 查询科室申领列表 */
    getList() {
      this.loading = true;
      const params = { ...this.queryParams };
      params.billType = 1;
      listApply(params).then(response => {
        this.applyList = response.rows || [];
        this.total = response.total != null ? response.total : 0;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt : 0;
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        this.$nextTick(() => {
          this.restoreMainPageSelection();
          this.scheduleApplyLayoutRefresh();
        });
        if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
          this.fillListTotalAmtFallback(params);
        }
      }).catch(() => {
        this.applyList = [];
        this.total = 0;
        this.totalInfo = { totalAmt: 0 };
        this.loading = false;
        this.scheduleApplyLayoutRefresh();
      });
    },
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listApply({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    nameBtn() {
      if (!this.form.departmentId) {
        this.$modal.msgError("请先选择科室");
        return;
      }
      this.selectTarget = 'apply'
      this.DialogComponentShow = true
    },
    closeDialog() {
      this.DialogComponentShow = false
    },
    /** 打开新增制单模板弹窗：有选中模板则往当前模板插入明细，无选中则先弹维护模板名称小窗 */
    openAddTemplateDialog() {
      if (this.selectedTemplate) {
        this.addTemplateAppendMode = true
        this.addTemplateForm = { materialKeyword: '', materialModel: '', warehouseName: '', speciSearch: '' }
        this.addTemplateMaterialList = []
        this.addTemplateTotal = 0
        this.checkedAddTemplateEntry = []
        this.addTemplateDetailPageNum = 1
        this.addTemplateDetailPageSize = 10
        this.addTemplateSelectedMap = {}
        this.addTemplateSelectedIds = []
        this.addTemplateDialogVisible = true
        this.loadAddTemplateStockList()
      } else {
        this.templateNameDialogMode = 'new'
        this.newTemplateName = ''
        this.newTemplateNameDialogVisible = true
      }
    },
    getAddTemplateRowKey(row) {
      if (!row) return null
      if (row.pickKey) return String(row.pickKey)
      if (row.materialId != null && row.warehouseId != null) {
        return `${row.materialId}__${row.warehouseId}`
      }
      return row.id != null ? String(row.id) : null
    },
    /** 加载可用库存（耗材+仓库），含库存数量为 0 */
    loadAddTemplateStockList() {
      this.addTemplateLoading = true
      const kw = normalizeMaterialSearchKeyword((this.addTemplateForm.materialKeyword || '').trim())
      const model = normalizeMaterialSearchKeyword((this.addTemplateForm.materialModel || '').trim())
      const wh = normalizeMaterialSearchKeyword((this.addTemplateForm.warehouseName || '').trim())
      const spec = normalizeMaterialSearchKeyword((this.addTemplateForm.speciSearch || '').trim())
      const q = {
        pageNum: this.addTemplateDetailPageNum,
        pageSize: this.addTemplateDetailPageSize,
        includeZeroQty: true
      }
      if (kw) q.materialName = kw
      if (model) q.materialModel = model
      if (wh) q.warehouseName = wh
      if (spec) q.materialSpeci = spec
      return listDeptApplyAvailableStock(q).then(res => {
        const rows = (res && res.rows) ? res.rows : []
        this.addTemplateMaterialList = rows.map(row => {
          const materialId = row.materialId
          const warehouseId = row.warehouseId
          const pickKey = (materialId != null && warehouseId != null)
            ? `${materialId}__${warehouseId}`
            : null
          return {
            ...row,
            id: pickKey,
            pickKey,
            materialId,
            warehouseId,
            warehouseName: row.warehouseName,
            code: row.materialCode,
            name: row.materialName,
            speci: row.materialSpeci,
            model: row.materialModel,
            price: row.unitPrice,
            registerNo: row.registerNo
          }
        })
        this.addTemplateTotal = res && res.total != null ? Number(res.total) : 0
        this.$nextTick(() => this.calcAddTemplateTableHeight())
      }).catch(() => {
        this.addTemplateMaterialList = []
        this.addTemplateTotal = 0
      }).finally(() => {
        this.addTemplateLoading = false
      })
    },
    /** 申领明细另存为制单模板：先维护名称 */
    openSaveAsTemplateDialog() {
      const list = this.basApplyEntryList || []
      if (!list.length) {
        this.$message.warning('请先添加明细后再另存为模板')
        return
      }
      this.templateNameDialogMode = 'saveAs'
      this.newTemplateName = ''
      this.newTemplateNameDialogVisible = true
    },
    /** 关闭新增制单模板弹窗 */
    closeAddTemplateDialog() {
      this.addTemplateDialogVisible = false
      this.addTemplateAppendMode = false
      this.addTemplateForm = { materialKeyword: '', materialModel: '', warehouseName: '', speciSearch: '' }
      this.addTemplateMaterialList = []
      this.addTemplateTotal = 0
      this.checkedAddTemplateEntry = []
      this.addTemplateSelectedMap = {}
      this.addTemplateSelectedIds = []
    },
    /** 新增制单模板-搜索 */
    handleAddTemplateSearch() {
      this.addTemplateDetailPageNum = 1
      this.loadAddTemplateStockList()
    },
    /** 重置搜索条件 */
    handleAddTemplateReset() {
      this.addTemplateForm = { materialKeyword: '', materialModel: '', warehouseName: '', speciSearch: '' }
      this.addTemplateDetailPageNum = 1
      this.loadAddTemplateStockList()
    },
    /** 新增制单模板-明细分页变更 */
    handleAddTemplateDetailPagination() {
      this.loadAddTemplateStockList()
    },
    /** 计算插入明细表高度（对齐 RK-添加明细 updateFilterTableHeight） */
    calcAddTemplateTableHeight() {
      if (!this.addTemplateDialogVisible) return
      const run = () => {
        const panel = this.$refs.addTemplateTablePanel
        const pagWrap = this.$refs.addTemplatePaginationWrap
        if (!panel || !panel.getBoundingClientRect) return
        const panelH = panel.clientHeight || panel.getBoundingClientRect().height
        if (!panelH) return
        const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8
        const next = Math.floor(panelH - pagH)
        const height = Math.max(200, next)
        if (Math.abs(this.addTemplateTableHeight - height) >= 2) {
          this.addTemplateTableHeight = height
        }
        this.$nextTick(() => {
          const table = this.$refs.addTemplateEntryTable
          if (table && table.doLayout) table.doLayout()
        })
      }
      this.$nextTick(run)
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run)
      ;[50, 120, 300].forEach(ms => setTimeout(run, ms))
    },
    /** 插入明细选中行高亮（对齐 RK apply-row-selected） */
    addTemplateDetailRowClassName({ row }) {
      const key = this.getAddTemplateRowKey(row)
      if (key && this.addTemplateSelectedMap && this.addTemplateSelectedMap[key]) {
        return 'apply-row-selected'
      }
      return ''
    },
    /** 双击切换勾选（对齐 RK-添加明细） */
    handleAddTemplateRowDblclick(row, column) {
      if (!row) return
      if (column && column.type === 'selection') return
      const table = this.$refs.addTemplateEntryTable
      if (!table) return
      const key = this.getAddTemplateRowKey(row)
      const selected = !!(key && this.addTemplateSelectedMap && this.addTemplateSelectedMap[key])
      table.toggleRowSelection(row, !selected)
    },
    /** 首字母（用于搜索过滤） */
    _getFirstLetters(str) {
      if (!str || typeof str !== 'string') return ''
      try {
        return pinyin(str, { pattern: 'first', toneType: 'none' }).replace(/\s/g, '') || ''
      } catch (e) {
        return ''
      }
    },
    rowAddTemplateMaterialIndex({ row, rowIndex }) {
      row._index = rowIndex + 1
    },
    /** 新增制单模板弹窗内：添加明细（打开库存选择，与科室申领添加一致） */
    nameBtnForTemplate() {
      if (!this.addTemplateForm.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      this.selectTarget = 'template'
      this.currentSelectWarehouseValue = this.addTemplateForm.warehouseId
      this.DialogComponentShow = true
    },
    /** 删除新增制单模板明细（多选） */
    handleDeleteAddTemplateEntry() {
      const rows = this.checkedAddTemplateEntry
      if (!rows || rows.length === 0) {
        this.$modal.msgError('请先选择要删除的明细')
        return
      }
      this.addTemplateEntryList = this.addTemplateEntryList.filter(row => !rows.includes(row))
    },
    handleAddTemplateEntrySelectionChange(rows) {
      this.checkedAddTemplateEntry = rows || []
      const pageList = this.addTemplateDetailPageList || []
      const pageKeys = new Set(pageList.map(r => this.getAddTemplateRowKey(r)).filter(Boolean))
      Object.keys(this.addTemplateSelectedMap || {}).forEach(k => {
        if (pageKeys.has(k)) {
          this.$delete(this.addTemplateSelectedMap, k)
        }
      })
      ;(rows || []).forEach(row => {
        const key = this.getAddTemplateRowKey(row)
        if (key) this.$set(this.addTemplateSelectedMap, key, row)
      })
      this.addTemplateSelectedIds = Object.keys(this.addTemplateSelectedMap || {})
    },
    rowAddTemplateEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1
    },
    /** 删除新增制单模板单行明细 */
    handleDeleteAddTemplateDetailRow(index) {
      this.addTemplateEntryList.splice(index, 1)
    },
    /** 确认：往当前模板插入明细（追加模式）或 保存为新制单模板（支持跨页勾选） */
    submitAddTemplate() {
      const list = Object.values(this.addTemplateSelectedMap || {})
      if (list.length === 0) {
        this.$message.warning('请至少勾选一条耗材明细')
        return
      }
      const toEntry = (row) => {
        const materialId = row.materialId != null ? row.materialId : row.id
        const warehouseId = row.warehouseId != null ? Number(row.warehouseId) : null
        return {
          materialId,
          warehouseId: Number.isFinite(warehouseId) ? warehouseId : null,
          warehouseName: row.warehouseName || '',
          availableStockQty: row.availableQty != null ? row.availableQty : 0,
          stockWarehouseId: Number.isFinite(warehouseId) ? warehouseId : null,
          stockWarehouse: Number.isFinite(warehouseId) ? {
            id: warehouseId,
            code: row.warehouseCode,
            name: row.warehouseName
          } : null,
          material: {
            id: materialId,
            code: row.materialCode || row.code,
            name: row.materialName || row.name,
            speci: row.materialSpeci || row.speci,
            model: row.materialModel || row.model,
            price: row.unitPrice != null ? row.unitPrice : row.price,
            registerNo: row.registerNo,
            fdUnit: row.unitName ? { unitName: row.unitName } : null,
            fdFactory: row.factoryName ? { factoryName: row.factoryName } : null,
            fdWarehouseCategory: row.warehouseCategoryName ? { warehouseCategoryName: row.warehouseCategoryName } : null,
            fdFinanceCategory: row.financeCategoryName ? { financeCategoryName: row.financeCategoryName } : null
          },
          qty: 1
        }
      }
      if (this.addTemplateAppendMode && this.selectedTemplate) {
        const existingKeys = new Set(
          (this.templateDetailList || []).map(e => {
            const mid = e.materialId
            const wid = e.warehouseId != null
              ? e.warehouseId
              : (e.stockWarehouseId != null ? e.stockWarehouseId : null)
            return (mid != null && wid != null) ? `${mid}__${wid}` : (mid != null ? String(mid) : null)
          }).filter(Boolean)
        )
        const duplicates = list.filter(row => {
          const key = this.getAddTemplateRowKey(row)
          return key && existingKeys.has(key)
        })
        if (duplicates.length > 0) {
          const name = (duplicates[0].materialName || duplicates[0].name || duplicates[0].materialCode || duplicates[0].code || '该耗材')
          this.$message.warning('【' + name + '】该产品在该仓库已存在模板中了，请勿重复维护！')
          return
        }
        const newEntries = list.map(toEntry)
        if (newEntries.some(e => e.warehouseId == null)) {
          this.$message.warning('所选明细缺少仓库信息，请重新选择')
          return
        }
        this.templateDetailList = (this.templateDetailList || []).concat(newEntries)
        this.$message.success('已插入明细，请点击保存按钮保存模板')
        this.closeAddTemplateDialog()
        return
      }
      const templateName = '制单模板_' + this.parseTime(new Date(), '{y}-{m}-{d} {h}:{i}')
      const payload = {
        templateName,
        warehouseId: null,
        remark: '',
        entryList: list.map(row => ({
          materialId: row.materialId != null ? row.materialId : row.id,
          warehouseId: row.warehouseId != null ? Number(row.warehouseId) : null,
          qty: 1
        }))
      }
      addApplyTemplate({ ...payload, templateType: 'SL' }).then(() => {
        this.$message.success('保存成功')
        this.closeAddTemplateDialog()
        if (this.templateDialogVisible) this.loadTemplateList()
      }).catch(() => {
        this.$message.error('保存失败')
      })
    },
    /** 双击模板：打开修改名称小窗 */
    openRenameTemplateDialog(item) {
      if (!item) return
      this.renameTemplateItem = item
      this.renameTemplateName = item.templateName || ''
      this.renameTemplateDialogVisible = true
    },
    /** 确定修改模板名称（仅更新内存，主弹窗点保存才提交） */
    confirmRenameTemplate() {
      const name = (this.renameTemplateName || '').trim()
      if (!name) {
        this.$message.warning('请输入模板名称')
        return
      }
      if (!this.renameTemplateItem) {
        this.renameTemplateDialogVisible = false
        return
      }
      const id = this.renameTemplateItem.id
      const idx = this.printTemplateList.findIndex(t => t.id === id)
      if (idx >= 0) this.$set(this.printTemplateList[idx], 'templateName', name)
      if (this.selectedTemplate && this.selectedTemplate.id === id) this.selectedTemplate.templateName = name
      this.renameTemplateDialogVisible = false
      this.renameTemplateItem = null
      this.$message.success('名称已更新，请点击保存按钮保存')
    },
    /** 关闭维护模板名称小窗（新建模板 / 另存为模板） */
    closeNewTemplateNameDialog() {
      this.newTemplateNameDialogVisible = false
      this.newTemplateName = ''
      this.templateNameDialogMode = 'new'
    },
    /** 确定维护模板名称：新建空模板，或将当前申领明细另存为模板 */
    confirmNewTemplateName() {
      const name = (this.newTemplateName || '').trim()
      if (!name) {
        this.$message.warning('请输入模板名称')
        return
      }
      if (this.templateNameDialogMode === 'saveAs') {
        this.confirmSaveAsTemplate(name)
        return
      }
      addApplyTemplate({ templateName: name, templateType: 'SL', warehouseId: null, remark: '', entryList: [] }).then(() => {
        this.$message.success('模板已创建，可点击新增插入明细后再保存')
        this.closeNewTemplateNameDialog()
        this.loadTemplateList()
      }).catch(() => {
        this.$message.error('创建失败')
      })
    },
    /** 将当前申领明细另存为制单模板（同耗材+仓库合并数量） */
    confirmSaveAsTemplate(templateName) {
      const list = this.basApplyEntryList || []
      if (!list.length) {
        this.$message.warning('请先添加明细后再另存为模板')
        return
      }
      const merged = new Map()
      list.forEach(row => {
        const materialId = row && row.materialId != null
          ? row.materialId
          : (row.material && row.material.id != null ? row.material.id : null)
        if (materialId == null || materialId === '') return
        const warehouseIdRaw = row.stockWarehouseId != null
          ? row.stockWarehouseId
          : (row.stockWarehouse && row.stockWarehouse.id != null
            ? row.stockWarehouse.id
            : row.warehouseId)
        const warehouseIdNum = warehouseIdRaw != null ? Number(warehouseIdRaw) : null
        const warehouseId = Number.isFinite(warehouseIdNum) ? warehouseIdNum : null
        const key = warehouseId != null ? `${materialId}__${warehouseId}` : String(materialId)
        const qtyNum = Number(row.qty)
        const qty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 1
        if (merged.has(key)) {
          const prev = merged.get(key)
          prev.qty = Number(prev.qty || 0) + qty
        } else {
          merged.set(key, {
            materialId,
            warehouseId,
            qty,
            material: row.material || null
          })
        }
      })
      const entryList = [...merged.values()].map((e, i) => ({
        materialId: e.materialId,
        warehouseId: e.warehouseId,
        qty: e.qty,
        sortOrder: i + 1
      }))
      if (!entryList.length) {
        this.$message.warning('明细中没有有效的耗材，无法另存为模板')
        return
      }
      addApplyTemplate({
        templateName,
        templateType: 'SL',
        warehouseId: null,
        remark: '',
        entryList
      }).then(() => {
        this.$message.success('已另存为模板，可在引用模板中使用')
        this.closeNewTemplateNameDialog()
      }).catch(() => {
        this.$message.error('另存为模板失败')
      })
    },
    /** 打开引用模板弹窗（制单模板） */
    handleRefTemplate() {
      if (!this.form.departmentId) {
        this.$modal.msgWarning('请先选择科室');
        return;
      }
      this.templateDialogVisible = true;
      this.templateNameSearch = '';
      this.printTemplateList = [];
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.loadTemplateList();
      this.$nextTick(() => this.calcTemplateDetailTableHeight());
    },
    /** 按模板名称加载制单模板列表；refresh 为 true 时不自动选中第一项（用于点击刷新按钮） */
    loadTemplateList(refresh) {
      listApplyTemplate({ templateName: this.templateNameSearch, templateType: 'SL' }).then(res => {
        // 前端再滤一层：排除申购(SG)模板
        const rows = res.data || [];
        this.printTemplateList = rows.filter(t => {
          const type = (t && t.templateType != null ? String(t.templateType) : 'SL').trim();
          return type === '' || type === 'SL';
        });
        if (refresh) {
          return;
        }
        if (this.printTemplateList.length > 0 && !this.selectedTemplate) {
          this.onSelectTemplate(this.printTemplateList[0]);
        } else if (this.printTemplateList.length === 0) {
          this.selectedTemplate = null;
          this.templateDetailList = [];
        }
      }).catch(() => {
        this.printTemplateList = [];
      });
    },
    /** 选择左侧模板，加载明细 */
    onSelectTemplate(item) {
      this.selectedTemplate = item;
      this.templateDetailPageNum = 1;
      this.templateDetailSelection = [];
      this.templateDetailSortProp = '';
      this.templateDetailSortOrder = null;
      getApplyTemplate(item.id).then(res => {
        const data = res.data || {};
        this.templateDetailList = data.entryList || [];
        this.enrichTemplateDetailStock(this.templateDetailList).then(() => {
          this.$nextTick(() => this.calcTemplateDetailTableHeight());
        });
      }).catch(() => {
        this.templateDetailList = [];
      });
    },
    /**
     * 按库存明细（科室申领可用库存：耗材+仓库聚合）补全模板明细的库存数量、仓库。
     * 已保存 warehouseId 的明细固定该仓；未指定仓时同耗材取可用数量最大的仓库。
     */
    enrichTemplateDetailStock(list) {
      const entries = Array.isArray(list) ? list : [];
      if (!entries.length) {
        return Promise.resolve(entries);
      }
      const ids = [...new Set(entries.map(e => e && e.materialId).filter(id => id != null && id !== ''))];
      if (!ids.length) {
        return Promise.resolve(entries);
      }
      const toNum = (v) => {
        const n = Number(v);
        return Number.isFinite(n) ? n : 0;
      };
      return Promise.all(ids.map(materialId =>
        listDeptApplyAvailableStock({ materialId, pageNum: 1, pageSize: 200, includeZeroQty: true })
          .then(res => {
            const rows = (res && res.rows) ? res.rows : [];
            return { materialId: String(materialId), rows };
          })
          .catch(() => ({ materialId: String(materialId), rows: [] }))
      )).then(results => {
        const rowsByMaterial = {};
        results.forEach(({ materialId, rows }) => {
          rowsByMaterial[materialId] = rows || [];
        });
        entries.forEach(entry => {
          if (!entry) return;
          const key = entry.materialId != null ? String(entry.materialId) : '';
          const rows = rowsByMaterial[key] || [];
          const preferWid = entry.warehouseId != null
            ? String(entry.warehouseId)
            : (entry.stockWarehouseId != null ? String(entry.stockWarehouseId) : null);
          let stock = null;
          if (preferWid) {
            stock = rows.find(r => r && String(r.warehouseId) === preferWid) || null;
          }
          if (!stock) {
            rows.forEach(row => {
              if (!row) return;
              if (!stock || toNum(row.availableQty) > toNum(stock.availableQty)) {
                stock = row;
              }
            });
          }
          if (stock) {
            const wid = stock.warehouseId != null ? stock.warehouseId : (preferWid != null ? Number(preferWid) : null);
            this.$set(entry, 'availableStockQty', stock.availableQty != null ? stock.availableQty : 0);
            this.$set(entry, 'warehouseId', wid);
            this.$set(entry, 'warehouseName', stock.warehouseName || entry.warehouseName || '');
            this.$set(entry, 'stockWarehouseId', wid);
            this.$set(entry, 'stockWarehouse', wid != null ? {
              id: wid,
              code: stock.warehouseCode,
              name: stock.warehouseName || entry.warehouseName
            } : null);
          } else if (preferWid || entry.warehouseName) {
            const wid = preferWid != null ? Number(preferWid) : null;
            this.$set(entry, 'availableStockQty', entry.availableStockQty != null ? entry.availableStockQty : 0);
            this.$set(entry, 'warehouseId', Number.isFinite(wid) ? wid : entry.warehouseId);
            this.$set(entry, 'stockWarehouseId', Number.isFinite(wid) ? wid : entry.stockWarehouseId);
            this.$set(entry, 'stockWarehouse', (Number.isFinite(wid) || entry.warehouseName) ? {
              id: Number.isFinite(wid) ? wid : entry.warehouseId,
              name: entry.warehouseName || ''
            } : null);
          } else {
            this.$set(entry, 'availableStockQty', null);
            this.$set(entry, 'stockWarehouseId', null);
            this.$set(entry, 'stockWarehouse', null);
          }
        });
        return entries;
      });
    },
    /** 计算引用模板右侧明细表高度（固定表头用；ref 在子弹窗子组件内） */
    calcTemplateDetailTableHeight() {
      this.$nextTick(() => {
        const dialog = (this.$children || []).find(c => c && c.$options && c.$options.name === 'DApplyTemplateDialog');
        const el = (dialog && dialog.$refs && dialog.$refs.templateDetailTableInner)
          || document.querySelector('.template-dialog-content .template-detail-table-panel .table-wrapper');
        if (el && el.clientHeight) {
          this.templateDetailTableHeight = Math.max(el.clientHeight, 200);
        }
        this.$nextTick(() => {
          const table = dialog && dialog.$refs && dialog.$refs.templateDetailTable;
          if (table && typeof table.doLayout === 'function') {
            table.doLayout();
          }
        });
      });
    },
    /** 关闭引用模板弹窗 */
    closeTemplateDialog() {
      this.templateDialogVisible = false;
      this.templateNameSearch = '';
      this.printTemplateList = [];
      this.selectedTemplate = null;
      this.templateDetailList = [];
      this.templateDetailPageNum = 1;
      this.templateDetailPageSize = 10;
    },
    /** 引用模板-明细分页变更（前端分页，无需请求） */
    handleTemplateDetailPagination() {
      // 页码/每页条数由 .sync 更新，templateDetailPageList 计算属性自动响应
    },
    /** 确认引用模板：将选中制单模板的明细应用到当前申领单 */
    confirmRefTemplate() {
      if (!this.selectedTemplate || !this.templateDetailList || this.templateDetailList.length === 0) {
        this.$message.warning('请选择有明细的制单模板');
        return;
      }
      this.templateDetailList.forEach(entry => {
        const material = entry.material || {};
        // 单价取模板明细 / 耗材档案 price
        const rawPrice = entry.unitPrice != null ? entry.unitPrice
          : (entry.price != null ? entry.price
            : (material.price != null ? material.price : null));
        const unitPrice = rawPrice != null && rawPrice !== '' ? Number(rawPrice) : null;
        const qty = entry.qty != null && entry.qty !== '' ? entry.qty : 1;
        const warehouseId = entry.warehouseId != null
          ? entry.warehouseId
          : (entry.stockWarehouseId != null
            ? entry.stockWarehouseId
            : (entry.stockWarehouse && entry.stockWarehouse.id != null ? entry.stockWarehouse.id : null));
        const warehouseName = entry.warehouseName
          || (entry.stockWarehouse && entry.stockWarehouse.name)
          || '';
        const row = {
          materialId: entry.materialId,
          material,
          qty: String(qty),
          unitPrice: unitPrice != null && !Number.isNaN(unitPrice) ? unitPrice : null,
          price: unitPrice != null && !Number.isNaN(unitPrice) ? unitPrice : null,
          amt: null,
          availableStockQty: entry.availableStockQty != null ? entry.availableStockQty : null,
          stockWarehouseId: warehouseId,
          stockWarehouse: entry.stockWarehouse || (warehouseId != null ? {
            id: warehouseId,
            name: warehouseName
          } : null),
          remark: entry.remark != null ? entry.remark : null
        };
        this.basApplyEntryList.push(row);
        if (row.qty && row.unitPrice != null) {
          this.qtyChange(row);
        }
      });
      this.calculateTotals();
      this.$message.success('已应用制单模板明细');
      this.closeTemplateDialog();
    },
    /** 右侧明细表勾选变更 */
    handleTemplateDetailSelectionChange(val) {
      this.templateDetailSelection = val || [];
    },
    /** 引用模板明细：表头升序/降序（产品编码、产品名称） */
    handleTemplateDetailSortChange({ prop, order }) {
      this.templateDetailSortProp = order ? (prop || '') : '';
      this.templateDetailSortOrder = order || null;
      this.templateDetailPageNum = 1;
    },
    getTemplateDetailTableRef() {
      const dialog = (this.$children || []).find(c => c && c.$options && c.$options.name === 'DApplyTemplateDialog');
      return (dialog && dialog.$refs && dialog.$refs.templateDetailTable) || this.$refs.templateDetailTable || null;
    },
    /** 双击明细行切换勾选 */
    handleTemplateDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const table = this.getTemplateDetailTableRef();
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const selection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = selection.indexOf(row) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    /** 删除当前模板中勾选的明细行（不删整模板） */
    handleDeleteTemplateDetail() {
      if (!this.selectedTemplate) {
        this.$message.warning('请先选择模板');
        return;
      }
      const rows = this.templateDetailSelection;
      if (!rows || rows.length === 0) {
        this.$message.warning('请先在右侧明细中勾选要删除的行');
        return;
      }
      const set = new Set(rows)
      this.templateDetailList = this.templateDetailList.filter(entry => !set.has(entry))
      this.templateDetailSelection = []
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef()
        if (table && typeof table.clearSelection === 'function') table.clearSelection()
      })
      this.$message.success('已移除选中的明细，请点击保存按钮保存模板')
    },
    /** 点击「模板名称」标题：取消选中所有模板并清空右侧明细 */
    clearSelectedTemplate() {
      this.selectedTemplate = null
      this.templateDetailList = []
      this.templateDetailPageNum = 1
      this.templateDetailSelection = []
      this.templateDetailSortProp = ''
      this.templateDetailSortOrder = null
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef()
        if (table && typeof table.clearSelection === 'function') table.clearSelection()
        this.calcTemplateDetailTableHeight()
      })
    },
    /** 刷新：重新加载模板列表并取消选中，不自动选中任一模板 */
    handleRefreshTemplate() {
      this.selectedTemplate = null
      this.templateDetailList = []
      this.templateDetailPageNum = 1
      this.templateDetailSelection = []
      this.templateDetailSortProp = ''
      this.templateDetailSortOrder = null
      this.loadTemplateList(true)
      this.$nextTick(() => {
        const table = this.getTemplateDetailTableRef()
        if (table && typeof table.clearSelection === 'function') table.clearSelection()
      })
      this.$message.success('已刷新，请重新选择模板')
    },
    /** 删除模板名称列表中的某一项（该模板） */
    handleDeleteTemplateItem(item) {
      if (!item || !item.id) return;
      this.$confirm('确定删除该制单模板吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return deleteApplyTemplate(item.id);
      }).then(() => {
        this.$message.success('删除成功');
        if (this.selectedTemplate && this.selectedTemplate.id === item.id) {
          this.selectedTemplate = null;
          this.templateDetailList = [];
          this.templateDetailPageNum = 1;
        }
        this.loadTemplateList();
      }).catch(() => {});
    },
    /** 保存当前选中的制单模板（更新模板及明细） */
    handleSaveTemplate() {
      if (!this.selectedTemplate || !this.selectedTemplate.id) {
        this.$message.warning('请先选择要保存的模板');
        return;
      }
      const entryList = (this.templateDetailList || []).map((e, i) => {
        const warehouseId = e.warehouseId != null
          ? Number(e.warehouseId)
          : (e.stockWarehouseId != null ? Number(e.stockWarehouseId) : null);
        return {
          materialId: e.materialId,
          warehouseId: Number.isFinite(warehouseId) ? warehouseId : null,
          qty: e.qty != null ? e.qty : 1,
          sortOrder: i + 1
        };
      });
      const missingWh = entryList.filter(e => e.materialId != null && e.warehouseId == null);
      if (missingWh.length > 0) {
        this.$message.warning('存在明细未关联仓库，请从可用库存重新插入后再保存');
        return;
      }
      const payload = {
        id: this.selectedTemplate.id,
        templateName: this.selectedTemplate.templateName,
        templateType: this.selectedTemplate.templateType || 'SL',
        warehouseId: this.selectedTemplate.warehouseId,
        remark: this.selectedTemplate.remark,
        entryList
      };
      updateApplyTemplate(payload).then(() => {
        this.$message.success('保存成功');
        getApplyTemplate(this.selectedTemplate.id).then(res => {
          this.templateDetailList = (res.data && res.data.entryList) ? res.data.entryList : [];
          this.templateDetailPageNum = 1;
          this.enrichTemplateDetailStock(this.templateDetailList);
        });
      }).catch(() => {});
    },
    selectData(val) {
      this.selectRow = val
      if (this.selectTarget === 'template') {
        val.forEach(item => {
          this.addTemplateEntryList.push({
            materialId: item.materialId,
            material: item.material || {},
            qty: item.qty || 1
          })
        })
      } else {
        let addedCount = 0;
        let skippedCount = 0;
        const normalizeId = (v) => {
          if (v == null) return null;
          const s = String(v).trim();
          return s === '' ? null : s;
        };
        const existedKeys = new Set(
          (this.basApplyEntryList || [])
            .filter(e => e && e.materialId != null)
            .map(e => {
              const mid = normalizeId(e.materialId) || "x";
              const wid = normalizeId(
                e.stockWarehouseId != null
                  ? e.stockWarehouseId
                  : (e.stockWarehouse && e.stockWarehouse.id != null
                    ? e.stockWarehouse.id
                    : e.warehouseId)
              ) || "x";
              return `${mid}__${wid}`;
            })
        );
        val.forEach(item => {
          const candidateKey = `${normalizeId(item.materialId) || "x"}__${normalizeId(item.warehouseId) || "x"}`;
          if (existedKeys.has(candidateKey)) {
            skippedCount++;
            return;
          }
          const unitPrice = item.unitPrice != null ? Number(item.unitPrice) : null
          const defaultQty = this.getDefaultApplyQtyFromMaterial(item)
          const row = {
            materialId: item.materialId,
            stockWarehouseId: item.warehouseId != null ? item.warehouseId : null,
            stockWarehouse: item.warehouseId != null ? {
              id: item.warehouseId,
              code: item.warehouseCode,
              name: item.warehouseName
            } : null,
            material: {
              id: item.materialId,
              code: item.materialCode,
              name: item.materialName,
              speci: item.materialSpeci,
              model: item.materialModel,
              registerNo: item.registerNo,
              packageSpeci: item.packageSpeci,
              minPackageQty: item.minPackageQty,
              minPackQty: item.minPackQty,
              minimumPackageQty: item.minimumPackageQty,
              isWay: item.isWay,
              fdUnit: item.unitName ? { unitName: item.unitName } : null,
              fdFactory: item.factoryName ? { factoryName: item.factoryName } : null,
              fdWarehouseCategory: item.warehouseCategoryName ? { warehouseCategoryName: item.warehouseCategoryName } : null,
              fdFinanceCategory: item.financeCategoryName ? { financeCategoryName: item.financeCategoryName } : null
            },
            unitPrice: unitPrice,
            qty: String(defaultQty),
            amt: '0',
            availableStockQty: item.availableQty != null ? item.availableQty : null,
            batchNo: null,
            batchNumer: null,
            beginTime: null,
            endTime: null,
            remark: null
          }
          this.basApplyEntryList.push(row)
          existedKeys.add(candidateKey);
          if (row.qty && row.unitPrice) {
            this.qtyChange(row);
          }
          addedCount++;
        })
        this.calculateTotals()
        if (addedCount > 0) {
          this.debouncedAutoSaveApply();
        }
        if (skippedCount > 0) {
          this.$message.warning(`已跳过 ${skippedCount} 条重复明细`);
        }
      }
    },
    /**
     * 科室申请默认数量：优先最小包装数；为空/空白/0/无效时返回 1。
     * 支持库存行字段、material 字段和 packageSpeci 文本提取。
     */
    getDefaultApplyQtyFromMaterial(item) {
      const src = item && typeof item === "object" ? item : {};
      const m = src.material && typeof src.material === "object" ? src.material : {};
      const toPositiveInt = (v) => {
        if (v == null || String(v).trim() === "") {
          return null;
        }
        const n = Number(v);
        if (!Number.isFinite(n) || n <= 0) {
          return null;
        }
        return Math.max(1, Math.floor(n));
      };
      const keys = ["minPackageQty", "minPackQty", "minimumPackageQty", "min_package_qty"];
      for (const key of keys) {
        const n = toPositiveInt(src[key]);
        if (n != null) return n;
      }
      for (const key of keys) {
        const n = toPositiveInt(m[key]);
        if (n != null) return n;
      }
      const packageSpeci = src.packageSpeci != null ? src.packageSpeci : m.packageSpeci;
      if (packageSpeci != null && String(packageSpeci).trim() !== "") {
        const txt = String(packageSpeci).trim();
        const pure = toPositiveInt(txt);
        if (pure != null) return pure;
        const mch = txt.match(/\d+(?:\.\d+)?/);
        if (mch) {
          const n = toPositiveInt(mch[0]);
          if (n != null) return n;
        }
      }
      return 1;
    },
    // 新增明细后防抖自动保存草稿
    debouncedAutoSaveApply() {
      if (this.applyAutoSaveTimer) {
        clearTimeout(this.applyAutoSaveTimer);
      }
      this.applyAutoSaveTimer = setTimeout(() => {
        this.applyAutoSaveTimer = null;
        this.saveApplyDraftSilently();
      }, 500);
    },
    // 科室申请静默保存（不关闭页面，不提示成功）
    saveApplyDraftSilently() {
      if (!this.open || !this.action || this.applyDraftSaving) {
        return;
      }
      if (!this.form.departmentId) {
        return;
      }
      const list = (this.basApplyEntryList || []).filter(item => item && item.materialId);
      if (!list.length) {
        return;
      }
      const invalidQty = list.some(item => item.qty == null || item.qty === '' || Number(item.qty) <= 0);
      if (invalidQty) {
        return;
      }
      if (!assertMinPackageQtyOnSave(this, list, '科室申领')) {
        return;
      }
      this.form.basApplyEntryList = this.basApplyEntryList;
      let totalAmt = 0;
      this.basApplyEntryList.forEach(item => {
        if (item.amt && !isNaN(item.amt)) {
          totalAmt += parseFloat(item.amt);
        }
      });
      this.form.totalAmount = this.toMoneyStorage(totalAmt);
      this.applyDraftSaving = true;
      const ax = { headers: { repeatSubmit: false, hideError: true } };
      const done = () => {
        this.applyDraftSaving = false;
      };
      if (this.form.id != null) {
        updateApply(this.form, ax).then(() => {}).catch(() => {}).finally(done);
      } else {
        addApply(this.form, ax).then((response) => {
          if (response && response.data) {
            if (response.data.id) {
              this.form.id = response.data.id;
            }
            if (response.data.applyBillNo) {
              this.form.applyBillNo = response.data.applyBillNo;
            }
            if (this.title === "添加科室申领") {
              this.title = "修改科室申领";
            }
          }
        }).catch(() => {}).finally(done);
      }
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    // 取消按钮：v-show 瞬时隐藏，再异步清空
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

    cancel() {
      if (this.applyAutoSaveTimer) {
        clearTimeout(this.applyAutoSaveTimer);
        this.applyAutoSaveTimer = null;
      }
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.detailSelectedRowMap = {};
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        applyBillNo: null,
        applyBillDate: null,
        warehouseId: null,
        departmentId: null,
        userId: null,
        applyBillStatus: null,
        billType: 1,
        auditDate: null,
        auditPersonName: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        remark: null
      };
      this.basApplyEntryList = [];
      this.detailSelectedRowMap = {};
      this.calculateTotals();
      this.resetForm("form");
    },
    //计算合计数量和金额
    calculateTotals() {
      let totalQty = 0;
      let totalAmount = 0;
      
      this.basApplyEntryList.forEach(item => {
        if (item.qty && !isNaN(item.qty)) {
          totalQty += parseFloat(item.qty);
        }
        if (item.amt && !isNaN(item.amt)) {
          totalAmount += parseFloat(item.amt);
        }
      });
      
      this.totalQty = totalQty;
      this.totalAmount = totalAmount;
      if (this.form) {
        this.form.totalAmount = typeof this.toMoneyStorage === 'function'
          ? this.toMoneyStorage(totalAmount)
          : totalAmount;
      }
    },
    // 表格合计方法
    getSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      let summaryLabelPlaced = false;
      columns.forEach((column, index) => {
        if (column.type === 'selection') {
          sums[index] = '';
          return;
        }
        const prop = column.property;
        if (!summaryLabelPlaced && (prop === 'index' || column.label === '序号')) {
          sums[index] = '合计';
          summaryLabelPlaced = true;
          return;
        }
        if (!prop) {
          return;
        }
        if (column.property === 'qty') {
          const values = data.map(row => {
            const v = row[prop];
            if (v === '' || v == null) return NaN;
            return Number(v);
          });
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = Number.isInteger(total) ? String(total) : total.toFixed(2);
          }
          return;
        }
        if (column.property === 'amt') {
          const values = data.map(row => Number(row[prop]));
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = this.formatAmount(total);
          }
          return;
        }
        if (column.property === 'pendingOutboundQty' || column.property === 'ckPendingAuditQty'
          || column.property === 'linkedCkQty' || column.property === 'ckAuditedQty' || column.property === 'whLineVoidQty') {
          const values = data.map(row => {
            const v = row[prop];
            if (v === '' || v == null) return NaN;
            return Number(v);
          });
          if (!values.every(v => isNaN(v))) {
            sums[index] = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
          }
        }
      });
      return sums;
    },
    fmtQty(v) {
      if (v === null || v === undefined || v === '') {
        return '—';
      }
      return v;
    },
    fmtMinPackageQty(row) {
      const src = row && typeof row === 'object' ? row : {};
      const m = src.material && typeof src.material === 'object' ? src.material : {};
      const keys = ['minPackageQty', 'minPackQty', 'minimumPackageQty', 'min_package_qty'];
      for (const key of keys) {
        const v = src[key] != null ? src[key] : m[key];
        if (v != null && String(v).trim() !== '') {
          return v;
        }
      }
      return '—';
    },
    openOutboundRefDialog(entryId) {
      this.outboundRefFilterEntryId = entryId;
      this.outboundRefDialogVisible = true;
    },
    outboundRefEntryLabel(entryId) {
      if (entryId == null || entryId === '') {
        return '—';
      }
      const list = this.basApplyEntryList || [];
      const idx = list.findIndex(e => e.id == entryId);
      return idx >= 0 ? `第${idx + 1}行` : `明细${entryId}`;
    },
    /** 引用历史单据：日期控件只选天，查询时补齐整天起止 */
    normalizeHistoryRefDay(val, endOfDay) {
      if (val == null || val === '') return null;
      const day = String(val).trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
      return endOfDay ? `${day} 23:59:59` : `${day} 00:00:00`;
    },
    buildHistoryRefDefaultQuery(pageSize) {
      const range = buildDefaultDateRange();
      return {
        pageNum: 1,
        pageSize: pageSize || 10,
        applyBillNo: null,
        applyBillStatus: '2',
        beginDate: String(range.beginDate).slice(0, 10),
        endDate: String(range.endDate).slice(0, 10),
        billType: 1
      };
    },
    historyRefBillRowClassName({ row }) {
      if (this.selectedHistoryRefBill && row && this.selectedHistoryRefBill.id === row.id) {
        return 'history-ref-bill-row--selected';
      }
      return '';
    },
    openHistoryRefDialog() {
      if (!this.form || !this.form.departmentId) {
        this.$message.warning('请先选择科室');
        return;
      }
      this.historyRefQuery = this.buildHistoryRefDefaultQuery(10);
      this.historyRefBillList = [];
      this.historyRefTotal = 0;
      this.historyRefDetailList = [];
      this.historyRefDetailSelection = [];
      this.selectedHistoryRefBill = null;
      this.historyRefDialogVisible = true;
      this.loadHistoryRefBillList();
      this.$nextTick(() => this.calcHistoryRefTableHeight());
    },
    closeHistoryRefDialog() {
      this.historyRefDialogVisible = false;
      this.historyRefBillList = [];
      this.historyRefDetailList = [];
      this.historyRefDetailSelection = [];
      this.selectedHistoryRefBill = null;
      this.historyRefTotal = 0;
    },
    handleHistoryRefSearch() {
      this.historyRefQuery.pageNum = 1;
      this.loadHistoryRefBillList();
    },
    handleHistoryRefReset() {
      this.historyRefQuery = this.buildHistoryRefDefaultQuery(this.historyRefQuery.pageSize || 10);
      this.loadHistoryRefBillList();
    },
    loadHistoryRefBillList() {
      this.historyRefLoading = true;
      const params = {
        ...this.historyRefQuery,
        beginDate: this.normalizeHistoryRefDay(this.historyRefQuery.beginDate, false),
        endDate: this.normalizeHistoryRefDay(this.historyRefQuery.endDate, true),
        billType: 1,
        orderByColumn: 'create_time',
        isAsc: 'desc'
      };
      listApply(params).then(res => {
        this.historyRefBillList = res.rows || [];
        this.historyRefTotal = res.total != null ? Number(res.total) : 0;
        this.selectedHistoryRefBill = null;
        this.historyRefDetailList = [];
        this.historyRefDetailSelection = [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow();
          this.calcHistoryRefTableHeight();
        });
      }).catch(() => {
        this.historyRefBillList = [];
        this.historyRefTotal = 0;
      }).finally(() => {
        this.historyRefLoading = false;
      });
    },
    getHistoryRefDialogVm() {
      return (this.$children || []).find(c => c && c.$options && c.$options.name === 'DApplyHistoryRefDialog') || null;
    },
    onSelectHistoryRefBill(row) {
      if (!row || !row.id) {
        this.selectedHistoryRefBill = null;
        this.historyRefDetailList = [];
        this.historyRefDetailSelection = [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow();
        });
        return;
      }
      // 同一行重复点击不重复拉明细
      if (this.selectedHistoryRefBill && this.selectedHistoryRefBill.id === row.id) {
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
          if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow(row);
        });
        return;
      }
      this.selectedHistoryRefBill = row;
      this.historyRefDetailLoading = true;
      this.historyRefDetailSelection = [];
      this.$nextTick(() => {
        const dialog = this.getHistoryRefDialogVm();
        const billTable = dialog && dialog.$refs && dialog.$refs.historyRefBillTable;
        if (billTable && typeof billTable.setCurrentRow === 'function') billTable.setCurrentRow(row);
      });
      getApply(row.id).then(res => {
        const data = (res && res.data) ? res.data : {};
        this.historyRefDetailList = data.basApplyEntryList || [];
        this.$nextTick(() => {
          const dialog = this.getHistoryRefDialogVm();
          const table = dialog && dialog.$refs && dialog.$refs.historyRefDetailTable;
          if (table && typeof table.clearSelection === 'function') table.clearSelection();
          this.calcHistoryRefTableHeight();
        });
      }).catch(() => {
        this.historyRefDetailList = [];
      }).finally(() => {
        this.historyRefDetailLoading = false;
      });
    },
    handleHistoryRefDetailSelectionChange(rows) {
      this.historyRefDetailSelection = rows || [];
    },
    handleHistoryRefDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const dialog = this.getHistoryRefDialogVm();
      const table = dialog && dialog.$refs && dialog.$refs.historyRefDetailTable;
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const selection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = selection.indexOf(row) !== -1;
      table.toggleRowSelection(row, !selected);
    },
    calcHistoryRefTableHeight() {
      if (!this.historyRefDialogVisible) return;
      const run = () => {
        const wraps = document.querySelectorAll('.history-ref-table-wrap');
        if (!wraps || !wraps.length) return;
        const rect = wraps[0].getBoundingClientRect();
        const h = Math.floor(rect.height || 0);
        if (h >= 160 && Math.abs(this.historyRefTableHeight - h) >= 2) {
          this.historyRefTableHeight = h;
        }
      };
      this.$nextTick(run);
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
      ;[50, 120, 300].forEach(ms => setTimeout(run, ms));
    },
    confirmRefHistoryBill() {
      const rows = this.historyRefDetailSelection || [];
      if (!rows.length) {
        this.$message.warning('请勾选要引用的明细');
        return;
      }
      const normalizeId = (v) => {
        if (v == null) return null;
        const s = String(v).trim();
        return s === '' ? null : s;
      };
      const existedKeys = new Set(
        (this.basApplyEntryList || [])
          .filter(e => e && e.materialId != null)
          .map(e => {
            const mid = normalizeId(e.materialId) || 'x';
            const wid = normalizeId(
              e.stockWarehouseId != null
                ? e.stockWarehouseId
                : (e.stockWarehouse && e.stockWarehouse.id != null ? e.stockWarehouse.id : e.warehouseId)
            ) || 'x';
            return `${mid}__${wid}`;
          })
      );
      let added = 0;
      let skipped = 0;
      rows.forEach(entry => {
        if (!entry || entry.materialId == null) {
          skipped++;
          return;
        }
        const material = entry.material || {};
        const warehouseId = entry.stockWarehouseId != null
          ? entry.stockWarehouseId
          : (entry.stockWarehouse && entry.stockWarehouse.id != null ? entry.stockWarehouse.id : null);
        const key = `${normalizeId(entry.materialId) || 'x'}__${normalizeId(warehouseId) || 'x'}`;
        if (existedKeys.has(key)) {
          skipped++;
          return;
        }
        const rawPrice = entry.unitPrice != null ? entry.unitPrice
          : (entry.price != null ? entry.price
            : (material.price != null ? material.price : null));
        const unitPrice = rawPrice != null && rawPrice !== '' ? Number(rawPrice) : null;
        const qty = entry.qty != null && entry.qty !== '' ? entry.qty : 1;
        const row = {
          materialId: entry.materialId,
          material,
          qty: String(qty),
          unitPrice: unitPrice != null && !Number.isNaN(unitPrice) ? unitPrice : null,
          price: unitPrice != null && !Number.isNaN(unitPrice) ? unitPrice : null,
          amt: null,
          availableStockQty: entry.availableStockQty != null ? entry.availableStockQty : null,
          stockWarehouseId: warehouseId,
          stockWarehouse: entry.stockWarehouse || (warehouseId != null ? {
            id: warehouseId,
            name: entry.stockWarehouse && entry.stockWarehouse.name
          } : null),
          remark: entry.remark != null ? entry.remark : null
        };
        this.basApplyEntryList.push(row);
        existedKeys.add(key);
        if (row.qty && row.unitPrice != null) {
          this.qtyChange(row);
        }
        added++;
      });
      this.calculateTotals();
      if (added > 0) {
        this.debouncedAutoSaveApply();
        this.$message.success(`已引用 ${added} 条明细${skipped > 0 ? `，跳过 ${skipped} 条重复` : ''}`);
        this.closeHistoryRefDialog();
      } else {
        this.$message.warning(skipped > 0 ? '所选明细均已存在，未新增' : '请勾选要引用的明细');
      }
    },

    //数量改变事件
    qtyChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotals();
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.calculateTotals();
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.billType = 1;
      this.queryParams.applyBillNo = null;
      this.queryParams.departmentId = null;
      this.queryParams.applyBillStatus = null;
      Object.assign(this.queryParams, buildDefaultDateRange());
      this.handleQuery();
    },
    // 多选框选中数据（跨页缓存）
    handleSelectionChange(selection) {
      const pageKeys = (this.applyList || [])
        .map((row) => this.getApplyMainRowKey(row))
        .filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      (selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) {
          this.$set(this.selectedRowMap, key, row);
        }
      });
      const ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
    },
    /** 双击行切换勾选（操作列/单号列除外） */
    handleMainRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'applyBillNo')) {
        return;
      }
      const table = this.$refs.applyMainTable;
      if (!table) return;
      const key = this.getApplyMainRowKey(row);
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id;
      getApply(id).then(response => {
        this.form = response.data;
        this.basApplyEntryList = response.data.basApplyEntryList || [];
        this.showEditDialog();
        this.calculateTotals();
        this.action = false;

        if(response.data.applyBillStatus == 1){
          this.form.applyBillStatus = '1';
        }else{
          this.form.applyBillStatus = '2';
        }

        this.title = "查看科室申领";
      });
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.form.applyBillStatus = '1';
      this.form.applyBillDate = this.getBillDate();
      this.title = "添加科室申领";
      this.action = true;
      const uid = this.$store.state.user.userId;
      this.form.userId = uid != null && uid !== '' ? uid : null;
      // 默认科室：取用户管理中维护的默认值
      const defaultDepartmentId = this.$store.getters.defaultDepartmentId || this.$store.state.user.defaultDepartmentId;
      if (defaultDepartmentId != null && defaultDepartmentId !== '') {
        this.form.departmentId = defaultDepartmentId;
      }
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getApply(id).then(response => {
        this.form = response.data;
        this.basApplyEntryList = response.data.basApplyEntryList || [];
        this.showEditDialog();
        this.calculateTotals();
        this.action = true;
        this.form.applyBillStatus = '1';
        this.title = "修改科室申领";
      });
    },
    /** 提交按钮 */
    submitForm() {
      // 验证科室是否选择
      if (!this.form.departmentId) {
        this.$modal.msgError("请先选择科室");
        return;
      }
      
      this.$refs["form"].validate(valid => {
        if (valid) {
          const validEntries = this.basApplyEntryList.filter(item => item.materialId);
          if (validEntries.length === 0) {
            this.$modal.msgError("请至少添加一条有效明细（选择耗材）");
            return;
          }
          const invalidQty = this.basApplyEntryList.filter(item =>
            item.materialId && (item.qty == null || item.qty === '' || Number(item.qty) <= 0)
          );
          if (invalidQty.length > 0) {
            this.$modal.msgError("存在明细数量为空或0，请填写有效数量后再保存。");
            return;
          }
          const missingWh = validEntries.filter(item => {
            const wid = item.stockWarehouseId != null
              ? item.stockWarehouseId
              : (item.stockWarehouse && item.stockWarehouse.id != null ? item.stockWarehouse.id : null);
            return wid == null || wid === '';
          });
          if (missingWh.length > 0) {
            const m = missingWh[0].material || {};
            const name = m.name || m.code || '该耗材';
            this.$modal.msgError(`【${name}】未关联库存仓库，请从可用库存重新选择后再保存。`);
            return;
          }
          const overStock = validEntries.filter(item => {
            const stockNum = Number(item.availableStockQty);
            const qtyNum = Number(item.qty);
            if (!Number.isFinite(qtyNum) || qtyNum <= 0) return false;
            // 无库存数或库存为 0 / 小于申领数量时拦截
            if (!Number.isFinite(stockNum) || stockNum <= 0) return true;
            return qtyNum > stockNum;
          });
          if (overStock.length > 0) {
            const row = overStock[0];
            const m = row.material || {};
            const name = m.name || m.code || '该耗材';
            const list = this.basApplyEntryList || [];
            let rowNo = list.indexOf(row) + 1;
            if (rowNo <= 0 && row.index != null) {
              rowNo = Number(row.index) || 1;
            }
            if (rowNo <= 0) rowNo = 1;
            this.$modal.msgError(`第${rowNo}行，产品名称【${name}】不能大于库存数量，请核对！`);
            return;
          }
          if (!assertMinPackageQtyOnSave(this, validEntries, '科室申领')) {
            return;
          }
          this.form.basApplyEntryList = this.basApplyEntryList;
          var totalAmt = 0;
          this.basApplyEntryList.forEach(item => {
            if (item.amt) {
              totalAmt += parseFloat(item.amt);
            }
          });
          this.form.totalAmount = this.toMoneyStorage(totalAmt);
          if (this.form.id != null) {
            updateApply(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              // 保存成功后不关闭弹窗，允许继续修改
              // this.open = false;
              this.getList();
            });
          } else {
            addApply(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              // 保存成功后更新表单ID，后续保存将变为修改操作
              // 后端返回的response.data就是basApply对象，包含id和applyBillNo
              if (response && response.data) {
                if (response.data.id) {
                  this.form.id = response.data.id;
                }
                if (response.data.applyBillNo) {
                  this.form.applyBillNo = response.data.applyBillNo;
                }
                // 更新标题为修改模式
                this.title = "修改科室申领";
              }
              // 保存成功后不关闭弹窗，允许继续修改
              // this.open = false;
              this.getList();
            }).catch(error => {
              console.error("新增失败:", error);
            });
          }
        }
      });
    },
    /** 弹窗内新增单据：不关弹窗；清空当前单并按列表「新增」初始化，切到添加科室申领 */
    handleModalNewBill() {
      const hasContent = !!(this.form && this.form.id)
        || (Array.isArray(this.basApplyEntryList) && this.basApplyEntryList.length > 0);
      const startNew = () => {
        this.checkedBasApplyEntry = [];
        this.action = true;
        this.title = '添加科室申领';
        this.handleAdd();
        this.form.id = null;
        this.form.applyBillNo = null;
        this.$set(this.form, 'applyBillStatus', '1');
        this.$set(this.form, 'billType', 1);
        this.editDialogKey += 1;
        this.$nextTick(() => {
          this.action = true;
          this.title = '添加科室申领';
          this.$set(this.form, 'applyBillStatus', '1');
          this.$set(this.form, 'billType', 1);
          if (typeof this.calculateTotals === 'function') {
            this.calculateTotals();
          }
        });
      };
      if (!hasContent) {
        startNew();
        return;
      }
      this.$modal.confirm('将清空当前单据并开始新增，是否继续？').then(() => {
        setTimeout(() => startNew(), 100);
      }).catch(() => {});
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id != null ? row.id : this.ids;
      this.$modal.confirm('是否确认删除所选科室申领数据？').then(() => {
        return delApply(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
	/** 科室申领明细序号 */
    rowBasApplyEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    /** 明细表行 class（悬停/勾选高亮由 apply-detail-table CSS 接管） */
    applyDetailRowClassName({ row, rowIndex }) {
      this.rowBasApplyEntryIndex({ row, rowIndex });
      const key = row.index;
      if (key != null && this.detailSelectedRowMap && this.detailSelectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    /** 科室申领明细添加按钮操作 */
    handleAddBasApplyEntry() {
      let obj = {};
      obj.materialId = "";
      obj.unitPrice = "";
      obj.qty = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.batchNumer = "";
      obj.remark = "";
      this.basApplyEntryList.push(obj);
      this.calculateTotals();
    },
    /** 科室申领明细删除按钮操作 */
    handleDeleteBasApplyEntry() {
      if (this.checkedBasApplyEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的科室申领明细数据");
      } else {
        const basApplyEntryList = this.basApplyEntryList;
        const checkedBasApplyEntry = this.checkedBasApplyEntry;
        this.basApplyEntryList = basApplyEntryList.filter(function(item) {
          return checkedBasApplyEntry.indexOf(item.index) == -1
        });
        this.calculateTotals();
      }
    },
    /** 删除明细行 */
    handleDeleteDetailRow(index) {
      this.basApplyEntryList.splice(index, 1);
      this.calculateTotals();
    },
    /** 复选框选中数据 */
    handleBasApplyEntrySelectionChange(selection) {
      this.checkedBasApplyEntry = selection.map(item => item.index);
      const map = {};
      (selection || []).forEach((row, idx) => {
        const key = row.index != null ? row.index : idx;
        map[key] = true;
      });
      this.detailSelectedRowMap = map;
    },
    /** 明细表双击切换勾选（勾选列除外；再双击取消） */
    handleDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') return;
      const table = this.$refs.basApplyEntry;
      if (!table || typeof table.toggleRowSelection !== 'function') return;
      const key = row.index;
      const selected = !!(key != null && this.detailSelectedRowMap && this.detailSelectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    /** 单据列表行：导出该单明细 */
    handleExportRowDetail(row) {
      if (!row || !row.id) {
        return
      }
      this.download('department/apply/export', {
        ...this.buildExportQueryParams(),
        exportBillIds: String(row.id)
      }, `apply_${row.applyBillNo || row.id}_${new Date().getTime()}.xlsx`)
    },
    /** 导出按钮操作（导出勾选单据明细） */
    handleExport() {
      if (!this.ids || this.ids.length === 0) {
        this.$modal.msgWarning('请先勾选要导出的单据')
        return
      }
      this.download('department/apply/export', {
        ...this.buildExportQueryParams(),
        exportBillIds: this.ids.join(',')
      }, `apply_${new Date().getTime()}.xlsx`)
    },
    buildExportQueryParams() {
      const params = { ...this.queryParams };
      params.billType = 1;
      return params;
    }
  }
};
</script>

<style scoped>
@import '../../caigou/jihua/styles/plan-modal-common.scss';

/* 内部弹窗样式 - 与 outWarehouse/apply 出库申请添加弹窗一致 */
::v-deep .local-modal-mask{
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  /* 禁止弹窗内容把主布局撑出纵向滚动条（95vh 曾导致超出主内容区高度） */
  overflow: hidden;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow-x: hidden;
  /* 弹窗白底自身不滚动，只在明细表 body 内滚动 */
  overflow-y: hidden;
  display: flex;
  flex-direction: column;
  padding-bottom: 16px;
  box-sizing: border-box;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  min-height: 40px;
}

::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

::v-deep .close-btn{
  border: none;
  background: transparent;
}

::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

/* 引用模板关闭按钮：悬停红色更醒目 */
::v-deep .template-dialog-content .close-btn.template-close-btn:hover,
::v-deep .template-dialog-content .close-btn.template-close-btn:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

::v-deep .modal-footer{
  padding: 16px 24px;
  text-align: right;
  border-top: 1px solid #EBEEF5;
  background: #F5F7FA;
}

::v-deep .modal-footer .el-button{
  margin-left: 12px;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 6px 20px 12px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

/* 主弹窗 apply-modal：与到货验收一致，三块区域铺满标题栏宽度 */
::v-deep .local-modal-content.apply-modal-root-content .el-form{
  padding: 8px 0 8px !important;
  overflow: visible;
  box-sizing: border-box;
}

::v-deep .local-modal-content.apply-modal-root-content .modal-header{
  padding: 6px 8px;
}

::v-deep .local-modal-content.apply-modal-root-content{
  padding-bottom: 8px;
}

::v-deep .local-modal-content .el-form.modal-form-wrapper{
  padding: 6px 20px 12px;
}

::v-deep .modal-form-wrapper{
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  overflow: hidden;
}

/* 弹窗内顶部字段区：模板/制单模板等仍用旧卡片样式；apply-modal-query-panel 由 plan-modal-common 接管 */
::v-deep .local-modal-content .form-fields-container:not(.apply-modal-query-panel){
  background: #fff;
  padding: 8px 16px 8px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 8px;
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  border: 1px solid #EBEEF5;
}

::v-deep .local-modal-content .form-fields-container .el-row:last-child{
  margin-bottom: 0;
}

/* 弹窗内表单紧凑布局（与出库申请一致） */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-input,
::v-deep .local-modal-content .modal-form-compact .el-select,
::v-deep .local-modal-content .modal-form-compact .el-date-picker{
  width: 140px;
  max-width: 140px;
}

::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor.el-input{
  height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

/* 弹窗内明细区：apply-modal-table-panel 由 plan-modal-common 接管边距 */
::v-deep .local-modal-content .modal-detail-section:not(.apply-modal-table-panel){
  margin-left: -20px;
  margin-right: -20px;
  width: calc(100% + 40px);
  box-sizing: border-box;
  margin-top: 4px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

::v-deep .local-modal-content .modal-detail-section .detail-toolbar-row{
  margin-top: 0;
  margin-bottom: 0;
  padding-top: 12px;
  padding-bottom: 12px;
  box-sizing: border-box;
}


/* 引用模板弹窗：尺寸/灰边与到货验收「新增」弹窗一致（plan-modal-common：padding 8px + 圆角阴影） */
::v-deep .local-modal-mask.template-dialog-mask {
  padding: 8px !important;
  align-items: stretch !important;
  justify-content: stretch !important;
  box-sizing: border-box !important;
  background: rgba(0, 0, 0, 0.35) !important;
}

::v-deep .local-modal-content.template-dialog-content{
  min-height: 0 !important;
  height: 100% !important;
  max-width: 100% !important;
  width: 100% !important;
  max-height: 100% !important;
  margin: 0 !important;
  border-radius: 6px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18) !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  /* 底部留白与顶部灰边一致 */
  padding-bottom: 8px !important;
}

::v-deep .template-dialog-body {
  padding: 0 !important;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

/* 顶部搜索框容器：与库存明细等页面的查询条件框风格一致 */
.template-search-box {
  background: #fff;
  padding: 12px 16px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  border: 1px solid #EBEEF5;
  margin-bottom: 12px;
  flex-shrink: 0;
}

.template-search-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 0;
  flex-shrink: 0;
}

.template-search-input {
  width: 260px;
}

/* 中部：搜索、取消、引用按钮行（位于搜索框与模板列表之间） */
.template-action-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  flex-shrink: 0;
}

/* 下部分：左右铺满，不再限制 max-height */
::v-deep .template-split-layout {
  display: flex;
  gap: 0;
  flex: 1;
  min-height: 0;
  max-height: none;
  overflow: hidden;
}

.template-list-box {
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid #EBEEF5;
  border-radius: 4px;
  overflow: hidden;
}

.template-list-title {
  padding: 4px 12px;
  background: #F5F7FA;
  font-weight: 600;
  font-size: 13px;
  color: #303133;
}

.template-list-inner {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  max-height: none;
}

.template-list-item {
  padding: 10px 12px;
  cursor: pointer;
  border-bottom: 1px solid #EBEEF5;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.template-list-item-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.template-list-item-delete {
  flex-shrink: 0;
  padding: 0 4px;
  color: #F56C6C;
}
.template-list-item-delete:hover {
  color: #f78989;
}
.template-list-item.active .template-list-item-delete {
  color: rgba(255,255,255,0.9);
}
.template-list-item.active .template-list-item-delete:hover {
  color: #fff;
}

.template-list-item:hover {
  background: #ECF5FF;
}

.template-list-item.active {
  background: #409EFF;
  color: #fff;
}

.template-list-empty {
  padding: 24px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}

/* 右侧：明细框（仅表格区域可滚动）+ 分页固定在外侧底部 */
.template-detail-table-wrap {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.template-detail-table-inner {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.template-detail-table-inner .el-table {
  width: 100%;
}

.template-detail-pagination {
  flex-shrink: 0;
  padding: 0 12px 12px;
  margin-bottom: 0;
  min-height: 32px;
  border-top: 1px solid #EBEEF5;
  background: #fff;
}

::v-deep .template-detail-pagination .pagination-container {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding: 4px 0 0 !important;
  height: auto !important;
}

::v-deep .template-detail-pagination .pagination-container .el-pagination {
  position: static !important;
  right: auto !important;
}

.template-detail-inner {
  flex: 1;
  overflow: auto;
  min-height: 0;
  max-height: none;
  padding: 4px 8px;
}

.template-detail-empty {
  padding: 24px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}

.template-dialog-footer {
  padding: 10px 12px;
  border-top: 1px solid #EBEEF5;
  text-align: right;
  flex-shrink: 0;
}

/* 弹窗内表格：高度由 el-table :height 控制（与出库申请一致） */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: auto;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .apply-modal-table-panel .table-wrapper{
  margin-top: 0 !important;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  padding-bottom: 0;
}

/* 主弹窗明细区：不重复出外层滚动条，纵向滚动只在表格 body 内 */
::v-deep .local-modal-content .modal-detail-section .table-wrapper{
  margin-top: 0;
  overflow: hidden;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) th {
  font-size: 15px !important;
  font-weight: 600 !important;
  background-color: #EBEEF5 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) th .cell {
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) thead th {
  background-color: #EBEEF5 !important;
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) thead th .cell {
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) th.is-leaf {
  background-color: #EBEEF5 !important;
  font-size: 15px !important;
  font-weight: 600 !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  padding-bottom: 0;
  box-sizing: border-box;
  overflow-y: auto !important;
  overflow-x: auto !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.25);
  border-radius: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.06);
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper {
  position: relative;
  z-index: 10 !important;
  background-color: #fff !important;
  margin-top: 0;
  box-shadow: 0 -1px 0 #ebeef5;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper {
  z-index: 11 !important;
  background-color: #fff !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper td {
  padding-top: 8px !important;
  padding-bottom: 10px !important;
  background-color: #fff !important;
}

/* 明细框表头/合计/表体：与到货验收 apply-detail-table 一致 */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.is-leaf {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table th .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table .el-table__fixed .el-table__fixed-footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}

/* 明细表紧凑行高 */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep tbody td.el-table__cell {
  padding: 4px 0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 1.35;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep thead th.el-table__cell {
  padding: 6px 0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table ::v-deep .el-input--small .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  padding: 0 6px !important;
  font-size: 13px !important;
}

/* 科室申领主弹窗：限制在内容区内。可用库存选择排除，按到货验收 SelectMaterialFilter 同等处理 */
::v-deep .local-modal-content:not(.template-dialog-content):not(.select-material-filter-content) {
  min-height: 0 !important;
  max-height: 100% !important;
  height: 100% !important;
}

/* 可用库存弹窗：铺满锁定后的内容区；底栏翻页不被裁切 */
::v-deep .select-material-filter-content {
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  overflow: hidden !important;
  padding-bottom: 0 !important;
  display: flex !important;
  flex-direction: column !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  scrollbar-width: thin;
  scrollbar-color: rgba(0, 0, 0, 0.25) rgba(0, 0, 0, 0.06);
}

/*
 * 明细表横向滚动条 12px（须放在 thin 规则之后，覆盖通配细滚动条）
 */
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

/* 防止表格列自动换行（非 apply-detail-table 保留原规则） */
::v-deep .local-modal-content .modal-detail-section .table-wrapper .el-table:not(.apply-detail-table) .el-table__cell {
  white-space: nowrap !important;
  overflow: hidden !important;
}

::v-deep .local-modal-content .modal-detail-section .table-wrapper .el-table:not(.apply-detail-table) .cell {
  white-space: nowrap !important;
  overflow: hidden !important;
}

/* 弹窗动画效果 */
.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active, .modal-zoom-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center center;
}

.modal-zoom-enter {
  opacity: 0;
  transform: scale(0.3) translateY(-50px);
}

.modal-zoom-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* 搜索区域：卡片样式由外层 .form-fields-container.list-query-panel 承担 */
.list-query-panel .el-form {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  background: transparent;
  padding: 0;
  border: none;
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.list-query-panel .el-form .el-row {
  margin-bottom: 8px;
}

.list-query-panel .el-form .el-row:last-child {
  margin-bottom: 0;
}

.list-query-panel .el-form .el-form-item {
  margin-bottom: 0;
}

.list-query-panel .el-form .query-row-first {
  margin-bottom: 10px;
}

.list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.list-query-panel .el-form .apply-query-field,
.list-query-panel .el-form .query-row-first-inner .apply-query-input {
  width: 170px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}

.list-query-panel .el-form .query-row-second .apply-query-field.el-select {
  width: 170px;
}

.list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .query-actions .el-button + .el-button {
  margin-left: 0;
}

.list-query-panel .el-form .query-row-second {
  margin-bottom: 0;
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 200px;
}

.list-query-panel .el-form .query-row-second > .el-col > .el-form-item {
  display: block !important;
  width: 100% !important;
  box-sizing: border-box;
  vertical-align: top;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) {
  white-space: nowrap;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item {
  white-space: normal;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  max-width: 100%;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.list-query-panel .el-form .query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}

.list-query-panel .el-form .query-row-second > .query-row-second-inner > .el-form-item {
  display: inline-flex !important;
  width: auto !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  flex: 0 0 auto;
  vertical-align: middle;
}

.list-query-panel .el-form .query-row-second-inner .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

/* 按钮行样式（仅弹窗内，勿影响主列表 list-toolbar 与搜索区间的全局留白） */
::v-deep .local-modal-content .mb8{
  flex-shrink: 0;
  margin-top: 0 !important;
  margin-bottom: 10px !important;
}

</style>

<style>
/* 与到货验收页面布局样式保持一致（非 scoped 确保生效） */
.app-container.d-apply-page {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 84px);
  height: calc(100vh - 84px);
  max-height: calc(100vh - 84px);
  overflow: hidden;
  box-sizing: border-box;
  padding-top: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 8px !important;
}
html body .app-container.d-apply-page {
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

.app-container.d-apply-page.is-select-filter-open {
  height: calc(100vh - 84px) !important;
  max-height: calc(100vh - 84px) !important;
  min-height: 0 !important;
  overflow: hidden !important;
  padding-top: 8px !important;
  padding-bottom: 0 !important;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .local-modal-mask:not(.select-material-filter-mask) {
  left: -8px;
  right: -8px;
  width: auto;
  position: absolute;
  overflow: hidden;
}

.app-container.d-apply-page .select-material-filter-mask {
  z-index: 3000;
  overflow: hidden;
}

.app-container.d-apply-page .select-material-filter-content .pagination-container {
  padding: 0 !important;
}

.app-container.d-apply-page .list-query-panel,
.app-container.d-apply-page .list-toolbar {
  flex: 0 0 auto;
}

.app-container.d-apply-page .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.app-container.d-apply-page .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* 底部分页 + 表头/行高：与到货验收完全一致 */
html body .app-container.d-apply-page .apply-table-panel > .apply-main-table {
  margin-bottom: 0 !important;
  overflow: visible !important;
}
html body .app-container.d-apply-page .apply-main-table::before,
html body .app-container.d-apply-page .apply-main-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  border: none !important;
}

html body .app-container.d-apply-page .apply-pagination-wrap,
html body .app-container.d-apply-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 6px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  flex-wrap: wrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  z-index: 2 !important;
}

html body .app-container.d-apply-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  margin-left: 0 !important;
  padding: 0 !important;
  font-size: 13px;
  color: #606266;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  min-width: 180px;
}

html body .app-container.d-apply-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.d-apply-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}

html body .app-container.d-apply-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}

html body .app-container.d-apply-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}

html body .app-container.d-apply-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  left: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
}

html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  font-family: inherit !important;
  box-sizing: border-box !important;
}

html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
  font-family: inherit !important;
}

/* 明细框「科室 / 金额」表头色（须写在通用表头色之后，否则会被 #334155 盖住） */
html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}

html body .app-container.d-apply-page .apply-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
html body .app-container.d-apply-page .apply-main-table .sort-caret {
  left: 7px !important;
}
html body .app-container.d-apply-page .apply-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
html body .app-container.d-apply-page .apply-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
html body .app-container.d-apply-page .apply-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
html body .app-container.d-apply-page .apply-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

html body .app-container.d-apply-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.d-apply-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}

html body .app-container.d-apply-page .apply-main-table th.apply-index-col,
html body .app-container.d-apply-page .apply-main-table td.apply-index-col {
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
}
html body .app-container.d-apply-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__body td.apply-col-billno > .cell,
html body .app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-billno > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.d-apply-page .apply-main-table th.apply-col-billno .cell {
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.d-apply-page .apply-main-table td.apply-col-billno .el-button--text {
  justify-content: flex-start !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

html body .app-container.d-apply-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}
html body .app-container.d-apply-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
  z-index: 6 !important;
  display: block !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:vertical,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}

.app-container.d-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.d-apply-page .apply-main-table .el-scrollbar__bar.is-vertical {
  width: 6px !important;
}

.app-container.d-apply-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.d-apply-page .apply-main-table.el-table {
  position: relative;
}

.app-container.d-apply-page .apply-main-table th.apply-select-col,
.app-container.d-apply-page .apply-main-table td.apply-select-col,
.app-container.d-apply-page .apply-main-table th.el-table-column--selection,
.app-container.d-apply-page .apply-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .apply-main-table td.apply-select-col,
.app-container.d-apply-page .apply-main-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.d-apply-page .apply-main-table th.apply-select-col,
.app-container.d-apply-page .apply-main-table th.el-table-column--selection {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-select-col,
.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection {
  background-color: #fafafa !important;
}

.app-container.d-apply-page .apply-main-table th.apply-action-col,
.app-container.d-apply-page .apply-main-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .apply-main-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.d-apply-page .apply-main-table th.apply-action-col {
  right: var(--apply-v-scrollbar, 0px) !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-action-col {
  background-color: #fafafa !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr > td,
.app-container.d-apply-page .apply-main-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr:hover > td,
.app-container.d-apply-page .apply-main-table .el-table__body tr:hover > td .cell,
.app-container.d-apply-page .apply-main-table .el-table__body tr:hover > td.apply-select-col,
.app-container.d-apply-page .apply-main-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.d-apply-page .apply-main-table .el-table__body tr:hover > td.apply-action-col {
  background-color: #D6EBFF !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td .cell {
  background-color: #B8DAFF !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col {
  background-color: #A0CBFF !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
.app-container.d-apply-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-select-col,
.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.el-table-column--selection,
.app-container.d-apply-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.d-apply-page .apply-main-table .el-table__header th.gutter {
  position: sticky !important;
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-bottom-color: #e2e8f0 !important;
}

/* 科室申领修改弹窗：对齐到货验收 apply-modal */
.app-container.d-apply-page.is-modal-open {
  height: calc(100vh - 84px) !important;
  max-height: calc(100vh - 84px) !important;
  min-height: 0 !important;
  overflow: hidden !important;
  padding-top: 8px !important;
  padding-bottom: 0 !important;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .local-modal-content.apply-modal-root-content {
  position: relative;
  overflow: hidden;
}

/* 往当前模板插入明细：嵌套在引用模板白底内，与到货验收 RK-添加明细完全一致 */
.app-container.d-apply-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  top: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: #fff !important;
  box-sizing: border-box;
  z-index: 3200;
  overflow: hidden;
  border-radius: 6px;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

.app-container.d-apply-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask .modal-header {
  padding: 6px 8px !important;
  background: #EBEEF5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.app-container.d-apply-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

html body .app-container.d-apply-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  width: 100% !important;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  border-radius: 6px !important;
  box-shadow: none !important;
}

.app-container.d-apply-page .template-dialog-content > .material-filter-mask.material-filter-mask--nested.add-template-mask > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff !important;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .material-filter-form > .apply-modal-query-panel {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding: 12px 8px !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
  background: #fff !important;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-track,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
html body .app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel .apply-pagination-wrap {
  flex: 0 0 auto;
  padding: 0;
  border-top: 1px solid #e2e8f0;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel .apply-pagination-wrap .pagination-container {
  height: auto !important;
  min-height: 52px;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding: 10px 14px 14px !important;
  background: #fff;
  border: none;
  border-top: 1px solid #eef2f7;
  border-radius: 0 0 10px 10px;
  box-shadow: none;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  overflow: visible;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-table-panel .apply-pagination-wrap .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
}

.app-container.d-apply-page .template-dialog-content .apply-inbound-nested-modal .apply-main-table .el-table__body tr.apply-row-selected > td {
  background-color: #B8DAFF !important;
}

/* 可用库存选择嵌套层：对齐 RK-添加明细 */
.app-container.d-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested {
  position: absolute;
  left: 0;
  right: -8px;
  top: 0;
  bottom: 0;
  width: auto;
  box-sizing: border-box;
  z-index: 3100;
}

.app-container.d-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-header {
  padding: 6px 8px !important;
  background: #EBEEF5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.app-container.d-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

html body .app-container.d-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
}

.app-container.d-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.app-container.d-apply-page .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-container.d-apply-page .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.d-apply-page .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 40px;
}

.app-container.d-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-left: 0 !important;
  margin-right: 0 !important;
  margin-bottom: 8px;
  padding-left: 12px;
  box-sizing: border-box;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row:last-child {
  margin-bottom: 0;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row > .el-col {
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > * {
  width: 140px !important;
  max-width: 140px !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-input {
  width: 150px !important;
  max-width: 150px !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow {
  flex: 1 1 auto !important;
  min-width: 200px;
  max-width: none !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-input,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-form-item__content > * {
  width: 100% !important;
  max-width: none !important;
}

/* 备注跟在审核日期后：固定适中宽度，避免通栏过长 */
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark {
  flex: 0 0 auto !important;
  min-width: 0;
  max-width: 280px !important;
}
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-form-item__content {
  flex: 0 0 auto !important;
}
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--remark .el-input {
  width: 220px !important;
  max-width: 220px !important;
}

/* 数量列输入框随列宽缩放 */
.app-container.d-apply-page .local-modal-content .apply-detail-table td.apply-qty-col .cell {
  overflow: visible;
}
.app-container.d-apply-page .local-modal-content .apply-detail-table .apply-detail-qty-input,
.app-container.d-apply-page .local-modal-content .apply-detail-table .apply-detail-qty-input.el-input {
  width: 100% !important;
  max-width: 100% !important;
  display: block;
}
.app-container.d-apply-page .local-modal-content .apply-detail-table .apply-detail-qty-input .el-input__inner {
  width: 100% !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content {
  max-width: 162px;
}

.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-select,
.app-container.d-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input {
  width: 162px !important;
  max-width: 162px !important;
}

/* 顶部金额：标签与数字均为红色 */
.app-container.d-apply-page .local-modal-content .apply-modal-header-amount .el-form-item__label {
  color: #f56c6c !important;
}
.app-container.d-apply-page .local-modal-content .apply-modal-header-amount .el-input__inner {
  color: #f56c6c !important;
  font-weight: 600;
  -webkit-text-fill-color: #f56c6c !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-detail-title {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

.app-container.d-apply-page .local-modal-content .apply-modal-toolbar.list-toolbar {
  flex: 0 0 auto;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

.app-container.d-apply-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  margin-top: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

.app-container.d-apply-page .local-modal-content .apply-modal-table-panel > .table-wrapper > .apply-detail-table {
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.app-container.d-apply-page .local-modal-content .apply-modal-table-panel > .table-wrapper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  border-bottom: none;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  height: 34px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-vertical {
  width: 8px !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection,
.app-container.d-apply-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection {
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

/* 操作列改 sticky，避免 fixed 列悬停不同步、表头丢失 */
.app-container.d-apply-page .local-modal-content .apply-detail-table th.apply-action-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table th.apply-action-col {
  right: var(--apply-detail-v-scrollbar, 0px) !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table th.apply-action-col .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  visibility: visible !important;
  opacity: 1 !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-action-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td .cell,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.el-table-column--selection,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.apply-action-col {
  background-color: #D6EBFF !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td .cell,
.app-container.d-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td.apply-action-col {
  background-color: #A0CBFF !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table .el-table__fixed .el-table__fixed-footer-wrapper,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
.app-container.d-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  border-bottom: none !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}

.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
.app-container.d-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
}
</style>
