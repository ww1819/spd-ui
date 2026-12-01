<template>
  <div class="app-container list-page outWarehouse-audit-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
                      placeholder="出库单号"
                      clearable
              class="apply-query-input apply-query-field"
                      @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment v-model="queryParams.departmentId" />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" :excludeWarehouseType="['高值', '设备']" placeholder="仓库"/>
            </div>
            <el-input
              v-model="queryParams.refBillNo"
              placeholder="引用单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
        </el-col>
      </el-row>

      <el-row :gutter="16" class="query-row-second">
        <el-col :span="24" class="query-row-second-inner">
          <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
              <el-radio-button label="bill">制单日期</el-radio-button>
              <el-radio-button label="audit">审核日期</el-radio-button>
            </el-radio-group>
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
          <el-form-item prop="billStatus" class="query-item-inline query-item-status">
            <el-select v-model="queryParams.billStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
              <el-option :label="'未审核'" :value="1" />
              <el-option :label="'已审核'" :value="2" />
            </el-select>
          </el-form-item>
          <el-form-item label="被引用状态" label-width="88px" class="query-item-inline query-item-doc-ref">
              <el-select v-model="queryParams.params.docRefStatus" clearable placeholder="全部" class="apply-query-field">
              <el-option v-for="o in docRefStatusOptions" :key="o.value" :label="o.label" :value="o.value" />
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
          icon="el-icon-check"
          class="spd-btn spd-btn--primary"
          :disabled="!canBatchAudit"
          @click="handleBatchAudit"
          v-hasPermi="['outWarehouse:apply:audit']"
        >审核</el-button>
        <el-button
          v-if="isZaoqiangTenant"
          type="warning"
          size="small"
          icon="el-icon-upload2"
          class="spd-btn"
          :disabled="!canBatchHisPush"
          @click="handleBatchHisPush"
        >推送HIS</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['outWarehouse:audit:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="warehouseList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" :selectable="selectableAuditRow" />
      <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="apply-index-col" />
      <el-table-column label="出库单号" align="left" header-align="center" prop="billNo" width="160" show-overflow-tooltip resizable sortable class-name="apply-col-billno" label-class-name="apply-col-billno">
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.billNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="科室" align="left" header-align="center" prop="department.name" width="160" show-overflow-tooltip resizable sortable class-name="apply-col-dept" label-class-name="apply-col-dept list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'department.name')" />
      <el-table-column label="制单人" align="center" prop="creater.nickName" width="90" show-overflow-tooltip resizable />
      <el-table-column label="制单日期" align="center" prop="billDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="仓库" align="left" header-align="center" prop="warehouse.name" width="110" show-overflow-tooltip resizable sortable class-name="apply-col-warehouse" label-class-name="apply-col-warehouse list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'warehouse.name')" />
      <el-table-column label="金额" align="center" prop="totalAmount" width="110" show-overflow-tooltip resizable sortable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency}}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="billStatus" width="100" min-width="90" class-name="col-bill-status" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus"/>
        </template>
      </el-table-column>
      <el-table-column v-if="isZaoqiangTenant" label="HIS推送" align="center" width="90" show-overflow-tooltip>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.billStatus == 2" :type="msunPushTag(scope.row.hisPushStatus).type" size="mini">
            {{ msunPushTag(scope.row.hisPushStatus).label }}
          </el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>

      <el-table-column label="审核人" align="center" prop="auditPerson.nickName" width="90" show-overflow-tooltip resizable />
      <el-table-column label="审核日期" align="center" prop="auditDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="打印状态" align="center" width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.printDate" type="success" size="small">已打印</el-tag>
          <el-tag v-else type="info" size="small">未打印</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="打印人" align="center" prop="printPerson" width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.printPerson || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="打印日期" align="center" prop="printDate" width="160" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span v-if="scope.row.printDate">{{ parseTime(scope.row.printDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="被引用" align="center" prop="docRefStatus" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.docRefStatus === 'NONE'" type="info" size="mini">未引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'PARTIAL'" type="warning" size="mini">部分引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'FULL'" type="success" size="mini">全部引用</el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="180">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-printer"
              @click="handlePrint(scope.row)"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >打印</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['outWarehouse:apply:edit']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['outWarehouse:apply:remove']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-document"
              @click="handleShowEntryChangeLog(scope.row)"
              v-hasPermi="['outWarehouse:apply:query']"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >变更记录</el-button>
            <el-button
              v-if="isZaoqiangTenant && scope.row.billStatus == 2"
              size="small"
              type="text"
              icon="el-icon-upload2"
              style="padding: 0 5px; margin: 0; color: #e6a23c;"
              @click="handleHisPush(scope.row)"
            >推送HIS</el-button>
            <el-button
              v-if="isZaoqiangTenant"
              size="small"
              type="text"
              icon="el-icon-tickets"
              style="padding: 0 5px; margin: 0;"
              @click="openHisBillView(scope.row)"
            >HIS单据</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div
      class="apply-pagination-wrap apply-pager-bar"
      ref="paginationWrap"
      style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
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
        :pager-count="7"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset -->
    <OutWarehouseAuditEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
    <MsunHisEntryView
      v-if="hisEntryView.visible"
      :visible.sync="hisEntryView.visible"
      :entry="hisEntryView.entry"
      :department="form.department"
    />
    <MsunHisBillView
      v-if="hisBillView.visible"
      :visible.sync="hisBillView.visible"
      :bill-id="hisBillView.billId"
      :bill-type="hisBillView.billType"
      :bill-no="hisBillView.billNo"
    />
    <OutWarehouseAuditPrintDialog v-if="modalObj.show" />

    <!-- 3、使用组件 -->
    <SelectInventory
      v-if="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      modal-title="CK-添加明细"
      :warehouseValue="warehouseValue"
      :lockedMaterialId="inventoryLockedMaterialId"
      :ignoreSelectedDetailRowIndex="inventoryPickRowIndex"
      :selectedDetails="stkIoBillEntryList"
      @closeDialog="closeDialog"
      @selectData="selectData"
    ></SelectInventory>

    <OutWarehouseAuditChangeLogDialog v-if="entryChangeLogDialog.visible" />
    <OutWarehouseAuditJsonDialog v-if="jsonViewer.visible" />
  </div>
</template>

<script>
import { listOutWarehouse, getOutWarehouse,
  delOutWarehouse, updateOutWarehouse, auditOutWarehouse, auditOutWarehouseBatch, listEntryChangeLog } from "@/api/warehouse/outWarehouse";
import { collectCkThScopeErrors } from '@/utils/auditBillScopeValidate';
import { assertBillEntriesForAudit, assertBillMaterialLinesQtyNotZero } from '@/utils/billEntryValidate';
import { DOC_REF_STATUS_OPTIONS } from '@/utils/docRefStatus'
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectDepartment from '@/components/SelectModel/SelectDepartment';
import { buildOutboundPrintRowFromDetail } from '@/views/warehouse/print/outboundPrintRow'
import {
  cloneStkOutEntryForDuplicate,
  cloneDocRefRowForDuplicate
} from '@/utils/outWarehouseBillRow'
import {STOCK_OUT_TEMPLATE} from '@/utils/printData'
import { isZaoqiangTenant, msunPushStatusMeta, canMsunRepush } from '@/utils/msunHis'
import { pushMsunOutbound } from '@/api/foundation/msunHisBill'
import MsunHisEntryView from '@/components/MsunHisEntryView'
import MsunHisBillView from '@/components/MsunHisBillView'

export default {
  name: "Audit",
  dicts: ['biz_status','bill_type','way_status'],
  components: {
    SelectWarehouse,
    SelectDepartment,
    MsunHisEntryView,
    MsunHisBillView,
    OutWarehouseAuditEditDialog: () => import('./components/OutWarehouseAuditEditDialog'),
    OutWarehouseAuditPrintDialog: () => import('./components/OutWarehouseAuditPrintDialog'),
    OutWarehouseAuditChangeLogDialog: () => import('./components/OutWarehouseAuditChangeLogDialog'),
    OutWarehouseAuditJsonDialog: () => import('./components/OutWarehouseAuditJsonDialog')
  },
  data() {
    return {
      hisEntryView: { visible: false, entry: null },
      hisBillView: { visible: false, billId: null, billType: '201', billNo: null },
      docRefStatusOptions: DOC_REF_STATUS_OPTIONS,
      // 遮罩层
      loading: true,
      DialogComponentShow: false,
      inventoryPickRowIndex: null,
      inventoryLockedMaterialId: null,
      warehouseValue: "",
      isShow: true,
      entryChangeLogDialog: {
        visible: false,
        loading: false,
        list: []
      },
      jsonViewer: {
        visible: false,
        title: '',
        content: ''
      },
      modalObj: {
        title: '选择打印方式',
        width: '520px',
        component: null,
        form: {
          value: null,
          row: null,
          printOrientation: 'portrait',
          paperType: 'a4'
        },
        ok: () => {
        },
        cancel: () => {
        }
      },
      // 选中数组
      ids: [],
      selectedRowMap: {},
      // 子表选中数据
      checkedStkIoBillEntry: [],
      detailSelectedRowMap: {},
      detailSelectionTick: 0,
      detailSummaryTick: 0,
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      /** 列表全量合计（后端 totalInfo） */
      totalInfo: {
        totalAmt: 0
      },
      mainTableHeight: 400,
      /** 弹窗明细表高度（按剩余空间测量） */
      detailTableHeightPx: null,
      // 出库表格数据
      warehouseList: [],
      selectRow: [],
      // 出库明细表格数据
      stkIoBillEntryList: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      //是否显示
      action: true,
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        refBillNo: null,
        materialId: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        // 默认不选择单据状态
        billStatus: null,
        userId: null,
        billType: null,
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
        params: {}
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        billDate: [
          { required: true, message: "制单日期不能为空", trigger: "blur" }
        ],
        warehouseId: [
          { required: true, message: "仓库ID不能为空", trigger: "blur" }
        ],
        departmentId: [
          { required: true, message: "科室ID不能为空", trigger: "blur" }
        ],
      },
      _lastSidebarNavTick: null
    };
  },
  computed: {
    /** 列表全量总金额（后端合计） */
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 当前页金额合计 */
    pageTotalAmtFormatted() {
      const list = this.warehouseList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    isZaoqiangTenant() {
      return isZaoqiangTenant(this.$store.getters.customerId)
    },
    selectedMainRows() {
      return Object.values(this.selectedRowMap || {})
    },
    /** 勾选全是未审核才可批量审核 */
    canBatchAudit() {
      const rows = this.selectedMainRows
      return rows.length > 0 && rows.every(r => r && r.billStatus != 2)
    },
    /** 勾选全是已审核且未推送/推送失败才可批量推送 HIS；与未审核混选时关闭 */
    canBatchHisPush() {
      if (!this.isZaoqiangTenant) return false
      const rows = this.selectedMainRows
      return rows.length > 0 && rows.every(r => r && r.billStatus == 2 && canMsunRepush(r.hisPushStatus))
    },
    /** 预览弹窗或已选「浏览器打印」时显示方向 */
    showPrintOrientation() {
      const m = this.modalObj
      if (!m || !m.form) return false
      return m.component === 'window-print-preview'
        || (m.component === 'print-type' && Number(m.form.value) === 2)
    },
    showPrintContent() {
      const m = this.modalObj
      if (!m || !m.form) return false
      return Number(m.form.value) === 2 || m.component === 'window-print-preview'
    },
    /** 与到货验收「添加入库」弹窗明细表高度一致；优先用实测剩余高度 */
    detailTableHeight() {
      if (this.detailTableHeightPx != null && this.detailTableHeightPx > 0) {
        return this.detailTableHeightPx;
      }
      return 'max(240px, calc(100vh - 360px))';
    },
    /** 制单日期 */
    billDateText() {
      if (!this.form || !this.form.billDate) {
        return '—';
      }
      return this.parseTime(this.form.billDate, '{y}-{m}-{d}') || '—'
    },
    /** 审核人 */
    auditorDisplayName() {
      const n = this.form && this.form.auditPersonName
      if (n) {
        return n
      }
      const p = this.form && this.form.auditPerson
      if (p) {
        return p.nickName || p.userName || '—'
      }
      return '—'
    },
    /** 审核日期 */
    auditorDateText() {
      if (!this.form || !this.form.auditDate) {
        return '—'
      }
      return this.parseTime(this.form.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') || '—'
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数，先让查询区/工具栏/表格壳完成首屏绘制
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList(true);
      });
    });
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    open(val) {
      if (val) {
        this.$nextTick(() => this.scheduleDetailTableHeightRefresh());
      } else {
        this.detailTableHeightPx = null;
      }
    },
    '$store.state.app.sidebarNavTick'(nav) {
      this.handleSidebarNavTick(nav);
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/OutWarehouseAuditEditDialog').catch(() => {});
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
        this.updateDetailTableHeight();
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
    scheduleDetailTableHeightRefresh() {
      const run = () => this.updateDetailTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 280].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    /** 按弹窗明细区剩余高度铺满，与到货验收/出库申请一致 */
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
      this.$nextTick(() => {
        const host = this.$children && this.$children.find(c => c.$refs && c.$refs.stkIoBillEntry);
        const table = (host && host.$refs.stkIoBillEntry) || null;
        if (table && typeof table.doLayout === 'function') {
          table.doLayout();
        }
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      // 与到货验收一致：勿再 +8，按翻页真实高度铺满，滑动条贴底栏
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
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
      this.resetPageFromSidebar();
    },
    resetPageFromSidebar() {
      this.DialogComponentShow = false;
      if (this.modalObj) {
        this.modalObj.show = false;
      }
      this.entryChangeLogDialog.visible = false;
      this.jsonViewer.visible = false;
      this.hisEntryView.visible = false;
      this.hisBillView.visible = false;
      this.open = false;
      this.action = true;
      this.reset();
      this.queryParams.pageNum = 1;
      this.getList(true);
    },
    msunPushTag(status) {
      return msunPushStatusMeta(status)
    },
    openHisEntryView(entry) {
      this.hisEntryView.entry = entry
      this.hisEntryView.visible = true
    },
    openHisBillView(row) {
      if (!row || !row.id) return
      this.hisBillView.billId = row.id
      this.hisBillView.billType = row.billType || '201'
      this.hisBillView.billNo = row.billNo
      this.hisBillView.visible = true
    },
    handleHisPush(row) {
      const billId = row && row.id
      if (!billId) return
      if (row.billStatus != 2) {
        this.$modal.msgWarning('未审核出库单不允许推送HIS')
        return
      }
      this.$modal.confirm('确认对该出库单执行 HIS 推送？').then(() => {
        return pushMsunOutbound(billId)
      }).then(() => {
        this.$modal.msgSuccess('HIS 推送已提交')
        if (this.form && this.form.id === billId) {
          this.handleView(row)
        }
        this.getList()
      }).catch(() => {})
    },
    /** 批量推送 HIS（仅已审核） */
    handleBatchHisPush() {
      if (!this.isZaoqiangTenant) return
      const selected = Object.values(this.selectedRowMap || {})
      const pushable = selected.filter(r => r.billStatus == 2 && canMsunRepush(r.hisPushStatus))
      if (!pushable.length) {
        this.$modal.msgWarning('请勾选已审核且未推送或推送失败的出库单')
        return
      }
      this.$modal.confirm('确认对选中的 ' + pushable.length + ' 条出库单执行 HIS 推送？').then(() => {
        const tasks = pushable.map(r =>
          pushMsunOutbound(r.id).then(() => ({ ok: true, billNo: r.billNo }))
            .catch(err => ({ ok: false, billNo: r.billNo, err }))
        )
        return Promise.all(tasks)
      }).then(results => {
        const failed = (results || []).filter(r => r && !r.ok)
        if (failed.length) {
          const nos = failed.map(r => r.billNo).filter(Boolean).join('、')
          this.$modal.msgWarning('推送完成，' + failed.length + ' 条失败' + (nos ? '：' + nos : ''))
        } else {
          this.$modal.msgSuccess('HIS 推送已提交')
        }
        this.getList()
      }).catch(() => {})
    },
    getSummariesWithRefresh(param) {
      void this.detailSummaryTick;
      return this.getSummaries(param);
    },
    refreshDetailSummary() {
      this.detailSummaryTick++;
      this.$nextTick(() => {
        const t = this.$refs.stkIoBillEntry;
        if (t && typeof t.doLayout === 'function') {
          t.doLayout();
        }
      });
    },
    formatEntryStockQty(row) {
      if (!row || row.stockQty == null || row.stockQty === '') {
        return '--';
      }
      const n = Number(row.stockQty);
      return Number.isFinite(n) ? n : row.stockQty;
    },
    getSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      const totalQty = (data || []).reduce((prev, item) => {
        const value = Number(item && item.qty);
        return !isNaN(value) ? prev + value : prev;
      }, 0);
      const totalAmt = (data || []).reduce((prev, item) => {
        const value = Number(item && item.amt);
        return !isNaN(value) ? prev + value : prev;
      }, 0);
      let summaryLabelPlaced = false;

      columns.forEach((column, index) => {
        if (column.type === 'selection') {
          sums[index] = '';
          return;
        }
        const prop = column.property;
        if (!summaryLabelPlaced && (prop === 'index' || column.label === '序号')) {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-label',
            style: { color: '#303133', fontWeight: '600' }
          }, '合计');
          summaryLabelPlaced = true;
          return;
        }
        // 价格列不合计，仅数量 + 金额；数字用 #F53F3F
        if (prop === 'qty') {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-num',
            style: { color: '#F53F3F', fontWeight: '600' }
          }, this.formatQty(totalQty));
          return;
        }
        if (prop === 'amt') {
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-num',
            style: { color: '#F53F3F', fontWeight: '600' }
          }, this.formatAmount(totalAmt));
          return;
        }
        sums[index] = '';
      });

      if (!isNaN(totalAmt)) {
        this.form.totalAmount = this.toMoneyStorage(totalAmt);
      }
      return sums;
    },
    getTotalSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if(index === 4){
          if (!values.every(value => isNaN(value))) {
            sums[index] = values.reduce((prev, curr) => {
              const value = Number(curr);
              if (!isNaN(value)) {
                return prev + curr;
              } else {
                return prev;
              }
            }, 0);
            sums[index] = this.formatAmount(sums[index]);
          }
        }
      });
      return sums;
    },
    /** 查询出库列表；弹窗打开时默认不刷新（顶部标签切回保留当前查看/编辑） */
    getList(allowWhenDialog) {
      if (this.open && !allowWhenDialog) {
        return;
      }
      this.loading = true;
      const status = this.queryParams.billStatus
      const baseQuery = { ...this.queryParams, billType: "201" }
      const finishList = () => {
        this.loading = false;
        this.$nextTick(() => {
          this.updateMainTableHeight();
          this.restoreMainPageSelection();
        });
      };
      // “未审核”兼容口径：兼容后端按 1 或 0 或 null 任一方案筛选
      if (String(status) === '1') {
        Promise.all([
          listOutWarehouse({ ...baseQuery, billStatus: 1 }),
          listOutWarehouse({ ...baseQuery, billStatus: 0 }),
          listOutWarehouse({ ...baseQuery, billStatus: null })
        ]).then((responses) => {
          const mergedMap = new Map()
          responses.forEach(res => {
            const rows = (res && res.rows) || []
            rows.forEach(row => {
              const key = row && row.id != null ? String(row.id) : JSON.stringify(row)
              if (!mergedMap.has(key)) mergedMap.set(key, row)
            })
          })
          const mergedRows = Array.from(mergedMap.values())
          this.warehouseList = mergedRows.filter(r => r.billStatus == null || Number(r.billStatus) === 0 || Number(r.billStatus) === 1)
          this.total = this.warehouseList.length
          const sum = this.warehouseList.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0)
          this.totalInfo = { totalAmt: Number.isFinite(sum) ? sum : 0 }
          finishList();
        }).catch(() => {
          this.loading = false;
          this.$nextTick(() => this.updateMainTableHeight());
        })
        return
      }
      listOutWarehouse(baseQuery).then(response => {
        const rows = (response && response.rows) || []
        if (String(status) === '2') {
          this.warehouseList = rows.filter(r => Number(r.billStatus) === 2)
          this.total = this.warehouseList.length
          const sum = this.warehouseList.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0)
          this.totalInfo = { totalAmt: Number.isFinite(sum) ? sum : 0 }
        } else {
          this.warehouseList = rows
          this.total = response.total
          const ti = (response && response.totalInfo) || {}
          const raw = ti.totalAmt != null ? ti.totalAmt : (ti.totalCkAmt != null ? ti.totalCkAmt : 0)
          const amt = Number(raw)
          this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 }
          if ((!Number.isFinite(amt) || amt === 0) && this.total > 0) {
            this.fillListTotalAmtFallback(baseQuery)
          }
        }
        finishList();
      });
    },
    /** 总金额兜底：按当前筛选条件取全量行汇总金额 */
    fillListTotalAmtFallback(queryParams) {
      const pageSize = Math.min(Number(this.total) || 0, 5000);
      if (pageSize <= 0) return;
      listOutWarehouse({ ...queryParams, pageNum: 1, pageSize }).then(res => {
        const rows = (res && res.rows) || [];
        const sum = rows.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
        if (Number.isFinite(sum) && sum !== 0) {
          this.totalInfo = { totalAmt: sum };
        }
      }).catch(() => {});
    },
    resolveChangeLogBillType() {
      return 'STK_IO_BILL_201';
    },
    jsonPreview(value) {
      if (!value) return '-';
      const s = String(value);
      return s.length > 80 ? s.slice(0, 80) + '...' : s;
    },
    prettyJson(value) {
      if (!value) return '';
      try {
        return JSON.stringify(JSON.parse(value), null, 2);
      } catch (e) {
        return String(value);
      }
    },
    showJsonDetail(title, value) {
      this.jsonViewer.title = title;
      this.jsonViewer.content = this.prettyJson(value);
      this.jsonViewer.visible = true;
    },
    handleShowEntryChangeLog(row) {
      const billId = row && row.id ? row.id : this.form.id;
      if (!billId) {
        this.$message.warning('请先保存单据后再查看变更记录');
        return;
      }
      this.entryChangeLogDialog.visible = true;
      this.entryChangeLogDialog.loading = true;
      listEntryChangeLog(this.resolveChangeLogBillType(), billId).then(res => {
        this.entryChangeLogDialog.list = (res && res.data) ? res.data : [];
      }).finally(() => {
        this.entryChangeLogDialog.loading = false;
      });
    },
    nameBtn() {
      if(!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      this.inventoryPickRowIndex = null
      this.inventoryLockedMaterialId = null
      //打开“弹窗组件”
      this.DialogComponentShow = true
      this.warehouseValue = this.form.warehouseId;
    },
    openPickBatchForRow(rowIndex) {
      if (!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      const row = this.stkIoBillEntryList[rowIndex]
      const mid =
        row && row.materialId != null && String(row.materialId).trim() !== ''
          ? row.materialId
          : row && row.material && row.material.id != null
            ? row.material.id
            : null
      if (!row || mid == null || String(mid).trim() === '') {
        this.$message({ message: '该行缺少耗材档案，无法按产品筛选库存', type: 'warning' })
        return
      }
      this.inventoryPickRowIndex = rowIndex
      this.inventoryLockedMaterialId = mid
      this.DialogComponentShow = true
      this.warehouseValue = this.form.warehouseId
    },
    closeDialog() {
      //关闭“弹窗组件”
      this.DialogComponentShow = false
      this.inventoryPickRowIndex = null
      this.inventoryLockedMaterialId = null
    },
    selectData(val) {
      const rows = Array.isArray(val) ? val : (val ? [val] : [])
      if (!rows.length) return
      const pickIdx = this.inventoryPickRowIndex
      if (pickIdx != null && pickIdx >= 0) {
        const item = rows[0]
        if (!item) {
          this.inventoryPickRowIndex = null
          this.inventoryLockedMaterialId = null
          return
        }
        const target = this.stkIoBillEntryList[pickIdx]
        if (!target) {
          this.inventoryPickRowIndex = null
          this.inventoryLockedMaterialId = null
          return
        }
        const existedOther = new Set(
          this.stkIoBillEntryList
            .map((e, i) => (i !== pickIdx && e && e.batchNo ? String(e.batchNo).trim() : ''))
            .filter(Boolean)
        )
        if (item.batchNo && existedOther.has(String(item.batchNo).trim())) {
          this.$modal.msgError('该批次号已在其它明细行使用，请选择其它批次')
          return
        }
        target.materialId = item.materialId
        target.unitPrice = item.unitPrice
        if (target.qty == null || String(target.qty).trim() === '') {
          target.qty = item.qty
        }
        target.batchNo = item.batchNo
        target.batchNumber = item.batchNumber || item.materialNo || ''
        target.beginTime = item.beginTime
        target.endTime = item.endTime
        target.remark = item.remark
        target.material = item.material
        target.supplierId = item.supplierId
        target.supplerId = item.supplerId != null ? item.supplerId : item.supplierId
        if (item.id != null) {
          target.stkInventoryId = item.id
          target.kcNo = String(item.id)
        } else {
          target.stkInventoryId = null
          target.kcNo = null
        }
        if (item.warehouseId != null) {
          target.warehouseId = item.warehouseId
        }
        this.qtyChange(target)
        this.inventoryPickRowIndex = null
        this.inventoryLockedMaterialId = null
        return
      }
      this.selectRow = val;
      rows.forEach((item) => {
        if (!item) return
        let obj = {};
        obj.materialId = item.materialId;
        obj.unitPrice = item.unitPrice;
        obj.qty = item.qty;
        obj.amt = item.amt;
        obj.batchNo = item.batchNo;
        obj.batchNumber = item.batchNumber || item.materialNo || "";
        obj.beginTime = item.beginTime;
        obj.endTime = item.endTime;
        obj.remark = item.remark;
        obj.material = item.material;
        obj.supplierId = item.supplierId;
        if (item.id != null) {
          obj.stkInventoryId = item.id
          obj.kcNo = String(item.id)
        }
        if (item.warehouseId != null) {
          obj.warehouseId = item.warehouseId
        }

        this.stkIoBillEntryList.push(obj);
        if (Array.isArray(this.form.docRefList)) {
          this.form.docRefList.push({ refType: null });
        }
      });
    },
    getStatDate(){
      let myDate = new Date();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let statDate = myDate.getFullYear().toString() + "-"  + month + "-" + "01 00:00:00"; //月初
      return statDate;
    },
    getEndDate(){
      let myDate = new Date();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let dayEnd = new Date(myDate.getFullYear(), month, 0).getDate(); //获取当月一共有多少天
      let day = dayEnd < 10 ? "0" + dayEnd : dayEnd;
      let endDate = myDate.getFullYear().toString() + "-" + month  + "-" + day + " 23:59:59"; //月末
      return endDate;
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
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
    // 取消按钮：v-show 瞬时隐藏，再异步清空表单（不销毁弹窗实例）
    cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        billNo: null,
        refBillNo: null,
        recipientName: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        totalAmount: null,
        remark: null,
        auditBy: null,
        createrName:null,
        auditPersonName:null,
        auditDate:null,
        docRefList: []
      };
      this.stkIoBillEntryList = [];
      this.inventoryPickRowIndex = null
      this.inventoryLockedMaterialId = null
      this.resetForm("form");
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
      this.refreshDetailSummary && this.refreshDetailSummary();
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
    },
    /** 嵌套字段排序：按 path 如 'warehouse.name' 取值后比较 */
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
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
          this.prefetchEditDialog();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.dateQueryType = 'bill';
      this.queryParams.beginDate = null;
      this.queryParams.endDate = null;
      this.queryParams.params = this.queryParams.params || {};
      this.queryParams.params.docRefStatus = null;
      this.handleQuery();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    /** 清空主列表勾选（审核成功后必须清，否则已审单据残留导致审核按钮一直灰色） */
    clearMainSelection() {
      this.selectedRowMap = {};
      this.ids = [];
      this.single = true;
      this.multiple = true;
      const table = this.$refs.applyMainTable;
      if (table && typeof table.clearSelection === 'function') {
        table.clearSelection();
      }
    },
    syncMainSelectionIds() {
      const ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
    },
    applyMainRowClassName({ row, rowIndex }) {
      this.warehouseListIndex({ row, rowIndex });
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table) {
        return;
      }
      const listByKey = {};
      (this.warehouseList || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) listByKey[key] = row;
      });
      // 用最新列表状态刷新勾选缓存；已审且不可再选的单据从勾选中剔除
      Object.keys(this.selectedRowMap || {}).forEach((key) => {
        const fresh = listByKey[key];
        if (fresh) {
          if (typeof this.selectableAuditRow === 'function' && !this.selectableAuditRow(fresh)) {
            this.$delete(this.selectedRowMap, key);
          } else {
            this.$set(this.selectedRowMap, key, fresh);
          }
        } else if (this.selectedRowMap[key] && Number(this.selectedRowMap[key].billStatus) === 2
          && !(this.isZaoqiangTenant && canMsunRepush(this.selectedRowMap[key].hisPushStatus))) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      this.syncMainSelectionIds();
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length || !this.warehouseList || !this.warehouseList.length) {
        return;
      }
      this.warehouseList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      const pageKeys = (this.warehouseList || [])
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
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'billNo')) {
        return;
      }
      if (typeof this.selectableAuditRow === 'function' && !this.selectableAuditRow(row)) {
        return;
      }
      const table = this.$refs.applyMainTable;
      if (!table) return;
      const key = this.getApplyMainRowKey(row);
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    /** 待审核可勾选（批量审核）；已接入 HIS 的租户，已审核且未推送/推送失败也可勾选（批量推送 HIS） */
    selectableAuditRow(row) {
      if (!row) return false
      if (row.billStatus != 2) return true
      return this.isZaoqiangTenant && canMsunRepush(row.hisPushStatus)
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id
      getOutWarehouse(id).then(response => {
        this.form = response.data;
        this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.showEditDialog();
        this.action = false;
        this.form.billStatus = '2';
        this.form.billType = '201';
        this.title = "查看出库";
      });
    },
    /** 审核按钮操作 */
    handleAudit(row) {
      this.reset();
      const id = row.id || this.ids
      const auditBy = this.$store.state.user.userId;
      getOutWarehouse(id).then(async res => {
        const data = res.data
        const docLabel = data.billType == 301 ? '退货单' : '出库单'
        if (!assertBillEntriesForAudit(data.stkIoBillEntryList, this, docLabel)) {
          return
        }
        const errs = await collectCkThScopeErrors(data, data.stkIoBillEntryList, data.billType)
        if (errs.length) {
          this.$modal.msgError(errs.join('；'))
          return
        }
        this.$modal.confirm('确定要审核"' + id + '"的数据项？').then(() => {
          return auditOutWarehouse({ id: id, auditBy: auditBy })
        }).then(() => {
          this.clearMainSelection()
          this.getList()
          this.$modal.msgSuccess('审核出库成功！')
        }).catch(() => {})
      }).catch(() => {})
    },
    /** 批量审核按钮操作（走服务端串行接口，避免 N 次并发审核超时） */
    handleBatchAudit() {
      const selected = Object.values(this.selectedRowMap || {}).filter(r => r && r.billStatus != 2)
      const ids = selected.map(r => r.id)
      if (!ids || ids.length === 0) {
        this.$modal.msgWarning("请先选择未审核的出库单");
        return;
      }
      this.$modal.confirm('确定要审核选中的"' + ids.length + '"条数据项？').then(() => {
        return auditOutWarehouseBatch(ids)
      }).then(res => {
        this.clearMainSelection()
        this.getList();
        const data = (res && res.data) || {}
        const fail = data.failCount || 0
        if (fail > 0) {
          this.$modal.msgWarning(res.msg || ('批量审核部分失败：成功 ' + (data.okCount || 0) + '，失败 ' + fail))
        } else {
          this.$modal.msgSuccess(res.msg || "批量审核成功！");
        }
      }).catch(err => {
        const msg = (err && err.response && err.response.data && err.response.data.msg) || (err && err.message) || '批量审核失败'
        this.$modal.msgError(msg)
      });
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getOutWarehouse(id).then(response => {
        this.form = response.data;
        // 已审/已有审核时间不可再改（与后端 WH-X-003 保护一致）
        if (response.data && (response.data.billStatus == 2 || response.data.auditDate)) {
          this.$modal.msgWarning('该单据已审核，不能修改；请刷新后查看。如需调整请走退库/退货流程')
          return
        }
        this.$set(this.form, 'docRefList', Array.isArray(response.data.docRefList) ? response.data.docRefList : []);
        // 勿强制写死 billStatus=1：保存时后端也会忽略审核态字段，避免竞态把已审打回待审
        if (this.form.billStatus == null || this.form.billStatus === '') {
          this.form.billStatus = '1'
        }
        this.form.billType = this.form.billType != null ? this.form.billType : '201';
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.showEditDialog();
        this.action = true;
        this.title = "修改出库";
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(async valid => {
        if (!valid) return
        if (!assertBillMaterialLinesQtyNotZero(this.stkIoBillEntryList, this)) {
          return
        }
        for (const [index, entry] of this.stkIoBillEntryList.entries()) {
          const bn = entry && entry.batchNo != null ? String(entry.batchNo).trim() : ''
          if (!bn) {
            this.$modal.msgError(`第${index + 1}行未选择批次，请点击「选批次」或通过「添加」选择库存`)
            return
          }
          if (entry.kcNo == null || String(entry.kcNo).trim() === '') {
            this.$modal.msgError(`第${index + 1}行缺少库存行标识，请重新选择批次`)
            return
          }
        }
        const batchMap = new Map()
        for (const [index, entry] of this.stkIoBillEntryList.entries()) {
          const key = entry && entry.batchNo && String(entry.batchNo).trim()
          if (!key) continue
          if (batchMap.has(key)) {
            this.$modal.msgError(`明细第${batchMap.get(key)}行与第${index + 1}行批次号重复，请检查后再保存`)
            return
          }
          batchMap.set(key, index + 1)
        }
        this.form.stkIoBillEntryList = this.stkIoBillEntryList
        if (!Array.isArray(this.form.docRefList)) {
          this.$set(this.form, 'docRefList', []);
        }
        const scopeErrs = await collectCkThScopeErrors(this.form, this.stkIoBillEntryList, this.form.billType)
        if (scopeErrs.length) {
          this.$modal.msgError(scopeErrs.join('；'))
          return
        }
        var totalAmt = 0
        this.stkIoBillEntryList.forEach(item => {
          if (item.amt) {
            totalAmt += parseFloat(item.amt)
          }
        })
        this.form.totalAmount = this.toMoneyStorage(totalAmt)
        if (this.form.id != null) {
          updateOutWarehouse(this.form).then(response => {
            this.$modal.msgSuccess('修改成功')
            this.open = false
            this.getList()
          })
        }
      })
    },
    /** 打印按钮操作 */
    handlePrint(row) {
      if (!row || row.id == null) {
        this.$modal.msgWarning('缺少单据信息，无法打印')
        return
      }
      // 先关弹窗再进打印页，避免遮罩残留盖住打印页
      this.open = false
      this.$router.push({
        path: '/print/outbound',
        query: {
          id: String(row.id),
          from: encodeURIComponent(this.$route.fullPath)
        }
      })
    },
    /** 弹窗内打印：仅已审核单据（全局） */
    handleModalPrint() {
      if (!this.form || !this.form.id) {
        this.$modal.msgWarning('缺少单据信息，无法打印')
        return
      }
      if (String(this.form.billStatus) !== '2') {
        this.$modal.msgWarning('请先完成审核后再打印')
        return
      }
      this.handlePrint(this.form)
    },
    doPrintOut(row, print) {
      this.getOutWarehouseDetail(row).then(result => {
        if (print) {
          this.$lodop.print(STOCK_OUT_TEMPLATE, [result])
        } else {
          this.$lodop.preview(STOCK_OUT_TEMPLATE, [result])
        }
      })
    },
    //组装打印信息
    getOutWarehouseDetail(row) {
      return getOutWarehouse(row.id).then(response => {
        return buildOutboundPrintRowFromDetail(row, response.data)
      })
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids
      if (row && (Number(row.billStatus) === 2 || row.auditDate)) {
        this.$modal.msgWarning('已审核单据不能删除，请走退库/退货流程；请刷新列表后查看')
        this.getList();
        return
      }
      this.$modal.confirm('是否确认删除出库编号为"' + ids + '"的数据项？').then(function() {
        return delOutWarehouse(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
        this.getList();
      });
    },
    /** 出库明细序号 */
    rowStkIoBillEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    applyDetailRowClassName({ row, rowIndex }) {
      this.rowStkIoBillEntryIndex({ row, rowIndex });
      void this.detailSelectionTick;
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected';
      }
      return '';
    },
    warehouseListIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 出库明细添加按钮操作 */
    handleAddStkIoBillEntry() {
      let obj = {};
      obj.materialId = "";
      obj.unitPrice = "";
      obj.qty = "";
      obj.price = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.batchNumber = "";
      obj.beginTime = "";
      obj.endTime = "";
      obj.remark = "";
      obj.supplierId = "";

      this.stkIoBillEntryList.push(obj);
    },
    /** 出库明细删除按钮操作 */
    handleDeleteStkIoBillEntry() {
      if (this.checkedStkIoBillEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的出库明细数据");
        return;
      }
      const removeSet = new Set(this.checkedStkIoBillEntry);
      const refs = Array.isArray(this.form.docRefList) ? this.form.docRefList : null;
      const nextEntries = [];
      const nextRefs = [];
      this.stkIoBillEntryList.forEach((item, idx) => {
        if (removeSet.has(item.index)) {
          return;
        }
        nextEntries.push(item);
        if (refs && idx < refs.length) {
          nextRefs.push(refs[idx]);
        }
      });
      this.stkIoBillEntryList = nextEntries;
      if (refs) {
        this.$set(this.form, 'docRefList', nextRefs);
      }
    },
    copyOutEntryRow(rowIndex) {
      const src = this.stkIoBillEntryList[rowIndex];
      if (!src) {
        return;
      }
      const clone = cloneStkOutEntryForDuplicate(src);
      this.stkIoBillEntryList.splice(rowIndex + 1, 0, clone);
      if (!Array.isArray(this.form.docRefList)) {
        this.$set(this.form, 'docRefList', []);
      }
      const refs = this.form.docRefList;
      const refRow = rowIndex < refs.length ? cloneDocRefRowForDuplicate(refs[rowIndex]) : { refType: null };
      refs.splice(rowIndex + 1, 0, refRow);
    },
    deleteOutEntryRow(rowIndex) {
      this.stkIoBillEntryList.splice(rowIndex, 1);
      if (Array.isArray(this.form.docRefList) && rowIndex < this.form.docRefList.length) {
        this.form.docRefList.splice(rowIndex, 1);
      }
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index);
      const nextMap = {};
      (selection || []).forEach((row) => {
        const idx = this.stkIoBillEntryList.indexOf(row);
        if (idx >= 0) nextMap[idx] = true;
      });
      this.detailSelectedRowMap = nextMap;
      this.detailSelectionTick++;
      this.$nextTick(() => {
        const t = this.$refs.stkIoBillEntry;
        if (t && typeof t.doLayout === 'function') t.doLayout();
      });
    },
    /** 导出按钮操作：按单据隔离（单据号、科室名称 + 明细） */
    handleExport() {
      const params = { ...this.queryParams, billType: this.queryParams.billType || '201' }
      if (this.ids && this.ids.length > 0) {
        params.exportBillIds = this.ids.join(',')
      }
      this.download('warehouse/outWarehouse/auditExportGroupedByBill', params, `出库单导出_${new Date().getTime()}.xlsx`)
    },
    /** 明细区：导出当前单据拣货单 */
    handleExportDetailPickList() {
      if (!this.form || !this.form.id) {
        this.$modal.msgWarning('单据未加载完成')
        return
      }
      const params = {
        billType: '201',
        exportBillIds: String(this.form.id),
        dateQueryType: this.queryParams.dateQueryType,
        beginDate: this.queryParams.beginDate,
        endDate: this.queryParams.endDate
      }
      const name = (this.form.billNo || this.form.id) + '_拣货单'
      this.download('warehouse/outWarehouse/auditExportGroupedByBill', params, `${name}_${new Date().getTime()}.xlsx`)
    }
  }
};
</script>

<style scoped>
.his-bill-status {
  line-height: 32px;
  font-size: 13px;
  color: #606266;
}
/* 内部弹窗：四周灰边等宽（与到货验收/出库申请一致） */
::v-deep .local-modal-mask:not(.material-filter-mask--nested){
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.35);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  box-sizing: border-box;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-bottom: 0;
  box-sizing: border-box;
  border-radius: 6px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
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
  padding: 8px 0 8px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-content: flex-start;
  box-sizing: border-box;
}

.table-header-with-tip { cursor: help; }
.table-header-with-tip .el-icon-question { margin-left: 2px; font-size: 12px; color: #909399; }
.his-bill-status { margin: 0 8px; color: #606266; font-size: 13px; line-height: 32px; }

/* 弹窗内三块区域：与标题栏同宽铺满（标题栏灰条为整行宽） */
::v-deep .local-modal-content .apply-modal-query-panel,
::v-deep .local-modal-content .apply-modal-toolbar.list-toolbar,
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-left: 0;
  margin-right: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel{
  margin-top: 0;
  margin-bottom: 0;
  flex-shrink: 0;
  padding: 6px 8px 8px;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row{
  margin-bottom: 8px;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row:last-child{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-third .el-date-editor{
  width: 100% !important;
  max-width: 100% !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row{
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 12px;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row > .el-col{
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item{
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label{
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
  color: #606266;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content{
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item.apply-modal-label-required .el-form-item__label,
::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label{
  color: #f56c6c !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before{
  content: none !important;
  display: none !important;
  margin-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .form-item-header-supplier .el-form-item__label{
  overflow: visible;
  padding-right: 6px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > *{
  width: 140px !important;
  max-width: 140px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow{
  flex: 1 1 auto !important;
  min-width: 200px;
  max-width: none !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--grow .el-form-item__content > *{
  width: 100% !important;
  max-width: none !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor{
  width: 150px !important;
  max-width: 150px !important;
}

/* 单据号 / 供应商：同宽紧凑输入（162px） */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-form-item__content{
  max-width: 162px;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-billno ::v-deep .el-input__inner,
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-supplier ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 弹窗内明细表区：与到货验收/出库申请一致（flex 铺满剩余高度） */
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-top: 0;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: none;
  border-radius: 0;
  box-shadow: none;
  overflow: hidden;
}

::v-deep .local-modal-content .apply-modal-toolbar{
  flex-shrink: 0;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-detail-title{
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

::v-deep .local-modal-content .apply-modal-table-panel .table-wrapper{
  margin-top: 0;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-table-panel .apply-detail-table{
  margin-bottom: 0 !important;
  box-shadow: none;
}

/* 明细表可编辑列：与「数量」列同尺度（约 98px，small） */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact{
  width: 98px !important;
  max-width: 98px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact.el-date-editor.el-input{
  width: 98px !important;
}

/* 明细表紧凑行高：单元格与输入框 */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell {
  padding: 4px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 1.35;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep thead th.el-table__cell {
  padding: 6px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-input--small .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  padding: 0 6px !important;
  font-size: 13px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date.el-input--small {
  height: 28px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}

/* 批号 / 有效期等可编辑列外层容器 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-edit-wrap{
  text-align: left;
  padding: 0;
}
/* 批号：单行输入 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-batch-wrap{
  width: 100%;
}
/* 有效期：日期选择器与「长期」勾选项同行紧凑排布 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap{
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-date-expiry,
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-expiry-date-wrap{
  flex: 1 1 auto;
  min-width: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check{
  flex: 0 0 auto;
  margin-left: 0;
  margin-right: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check ::v-deep .el-checkbox__label {
  padding-left: 4px;
  font-size: 12px;
}
/* 有效期：避免日历/清空图标压住日期文字 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-begin-date-wrap{
  width: 100%;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
  text-align: center;
  letter-spacing: 0;
}
/* 有值时隐藏灰色占位符（勿改 font-size，避免日期显示异常） */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::placeholder,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::-webkit-input-placeholder {
  color: transparent !important;
  opacity: 0 !important;
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-input,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-select,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .apply-modal-query-panel .el-date-editor{
  width: 140px;
  max-width: 140px;
}
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-input,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-select,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-picker,
::v-deep .local-modal-content .modal-form-compact .modal-detail-section .el-date-editor{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}

/* 单据号：列宽适中，过长时省略号，悬停看全文 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno .el-input{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 供应商：与单据号同宽，过长省略 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .el-form-item__content{
  line-height: normal;
  max-width: 162px;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-supplier-readonly,
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier ::v-deep .header-field-select-compact .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 保留旧 class 兼容（若别处引用） */
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .el-form-item__content{
  line-height: normal;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-textarea,
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-select-wide{
  width: 100% !important;
  max-width: 100% !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-textarea .el-textarea__inner {
  min-height: 28px !important;
  line-height: 1.45 !important;
  padding: 4px 8px;
  word-break: break-all;
  white-space: pre-wrap;
  resize: none;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-select-wide .el-input__inner {
  height: auto !important;
  min-height: 28px;
  line-height: 1.45 !important;
  white-space: normal !important;
  word-break: break-all;
  padding-top: 4px;
  padding-bottom: 4px;
}

/* 缩小所有输入框高度 */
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

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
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

/* 弹窗内表格：高度由 el-table :height 控制；外层不滚动，表体在表内滚动，合计行贴在表底 */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

/* 明细框表头：与耗材产品维护主表一致（冷静灰蓝） */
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

/* 表体横向滚动条与合计行错开（非明细表保留底部内边距） */
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  padding-bottom: 4px;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}

/* 合计行：主表区 + 左侧固定列底部同步，避免被滚动条或固定层盖住 */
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
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper td {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
}

/* 弹窗内非明细表滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-track,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb{
  background: #c1c1c1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对Element UI表格滚动条的通用样式（排除明细表） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar.is-vertical{
  width: 5px !important;
}
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar{
  opacity: 1 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb{
  background-color: #c0c4cc !important;
  border-radius: 3px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb:hover{
  background-color: #a8a8a8 !important;
}

/* 弹窗内通用滚动条（勿含 app-container，避免影响主列表） */
::v-deep .local-modal-content *::-webkit-scrollbar,
::v-deep .local-modal-mask *::-webkit-scrollbar{
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-track,
::v-deep .local-modal-mask *::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 4px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对弹窗内非明细表的表格滚动条 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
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

/* 确保页面容器有相对定位，以便内部弹窗正确定位 */
.app-container {
  position: relative;
}

/* 嵌套外弹窗高度随遮罩，禁止 95vh 顶破主内容区 */
::v-deep .local-modal-content:not(.material-filter-modal--nested) {
  min-height: 0 !important;
  max-height: 100% !important;
}

::v-deep .purchase-modal-content {
  min-height: 0 !important;
  max-height: 100% !important;
}

/* 弹窗内非明细表表格滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar {
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8 !important;
}

/* 主列表表格滚动条：与耗材产品维护一致（固定粗细，不随 hover 加粗） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  scrollbar-width: thin;
}

/*
 * 明细表：底部横向滚动条 + 合计行（必须放在 5px 通配滚动条规则之后）
 * scoped 内 [data-v-xxx] 优先级高于 unscoped，故在此覆盖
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

/*
 * RK-添加明细：横向滚动条与修改入库明细表一致（必须放在 5px 细滚动条规则之后）
 */
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  position: relative;
  z-index: 30 !important;
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper tr,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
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

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell .cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}

/* 表格样式优化 */
.el-table {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 10px;
}

.apply-table-panel > .apply-main-table {
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.el-table td {
  padding: 12px 0;
  color: #606266;
  border-bottom: 1px solid #EBEEF5;
}

.el-table tr:hover > td {
  background-color: #F5F7FA !important;
  transition: all 0.3s;
}

/* 搜索区域：卡片样式由外层 .form-fields-container.list-query-panel 承担，内层 el-form 不再重复包一层 */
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

.list-query-panel .el-form .apply-date-type-group {
  margin-right: 10px;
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

/* 出库打印弹窗：标题栏内「打印方向」 */
.print-dialog-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  padding-right: 36px;
  box-sizing: border-box;
}
.print-dialog-title-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.print-orientation-in-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-weight: normal;
  font-size: 14px;
}
.print-orientation-label {
  color: #606266;
}
</style>

<style>
/* 打印弹窗 append-to-body，标题行样式需非 scoped */
.out-warehouse-print-dialog .print-dialog-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
  padding-right: 36px;
  box-sizing: border-box;
}
.out-warehouse-print-dialog .print-dialog-title-text {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.out-warehouse-print-dialog .print-orientation-in-title {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-weight: normal;
  font-size: 14px;
}
.out-warehouse-print-dialog .print-orientation-label {
  color: #606266;
}

/* 与到货验收页面布局样式保持一致（非 scoped 确保生效） */
.app-container.outWarehouse-audit-page {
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
html body .app-container.outWarehouse-audit-page {
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

.app-container.outWarehouse-audit-page .list-query-panel,
.app-container.outWarehouse-audit-page .list-toolbar {
  flex: 0 0 auto;
}

.app-container.outWarehouse-audit-page .apply-table-panel {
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

.app-container.outWarehouse-audit-page .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* 底部分页：与到货验收完全一致 */
html body .app-container.outWarehouse-audit-page .apply-pagination-wrap,
html body .app-container.outWarehouse-audit-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 8px 14px !important;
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
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
}

html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  margin-left: 0 !important;
  padding: 0 !important;
  font-size: 13px;
  color: #606266;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  min-width: 180px;
}

html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}

html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}

html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-container {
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

html body .app-container.outWarehouse-audit-page .apply-pagination-wrap .pagination-container .el-pagination {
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

/* 主列表表头/行高：与到货验收一致 42px */
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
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

html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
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
  white-space: nowrap !important;
  font-family: inherit !important;
}
/* 明细框「科室 / 仓库 / 金额」表头色（须在通用表头色之后） */
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}


html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
/* 出库单号 / 仓库 / 科室：表头居中，明细左对齐（覆盖 body .cell 的 justify-content:center） */
html body .app-container.outWarehouse-audit-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body td.apply-col-billno > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-billno > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table td.apply-col-warehouse.el-table__cell > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body td.apply-col-warehouse > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-warehouse > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table td.apply-col-dept.el-table__cell > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body td.apply-col-dept > .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-dept > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-billno,
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-warehouse,
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-dept {
  text-align: center !important;
}
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-billno .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-warehouse .cell,
html body .app-container.outWarehouse-audit-page .apply-main-table th.apply-col-dept .cell {
  display: flex !important;
  width: 100% !important;
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.outWarehouse-audit-page .apply-main-table td.apply-col-billno .el-button--text {
  justify-content: flex-start !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
}

.app-container.outWarehouse-audit-page .apply-main-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
}

.app-container.outWarehouse-audit-page .apply-main-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}

.app-container.outWarehouse-audit-page .apply-main-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}

.app-container.outWarehouse-audit-page .apply-main-table .col-bill-status .cell {
  white-space: nowrap !important;
}

html body .app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:vertical,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  min-width: 2px !important;
  min-height: 4px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-scrollbar__bar.is-vertical {
  width: 6px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.outWarehouse-audit-page .apply-main-table.el-table {
  position: relative;
}

.app-container.outWarehouse-audit-page .apply-main-table th.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table th.el-table-column--selection,
.app-container.outWarehouse-audit-page .apply-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.outWarehouse-audit-page .apply-main-table td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.outWarehouse-audit-page .apply-main-table th.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table th.el-table-column--selection {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection {
  background-color: #fafafa !important;
}

.app-container.outWarehouse-audit-page .apply-main-table th.apply-action-col,
.app-container.outWarehouse-audit-page .apply-main-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}

.app-container.outWarehouse-audit-page .apply-main-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.outWarehouse-audit-page .apply-main-table th.apply-action-col {
  right: var(--apply-v-scrollbar, 0px) !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped td.apply-action-col {
  background-color: #fafafa !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr > td,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr > td .cell {
  transition: none !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr:hover > td,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr:hover > td .cell,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr:hover > td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr:hover > td.apply-action-col {
  background-color: #D6EBFF !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected > td,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected > td .cell {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col {
  background-color: #A0CBFF !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-select-col,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.el-table-column--selection,
.app-container.outWarehouse-audit-page .apply-main-table .el-table__body tr.el-table__row--striped.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}

.app-container.outWarehouse-audit-page .apply-main-table .el-table__header th.gutter {
  position: sticky !important;
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-bottom-color: #e2e8f0 !important;
}


/* AUDIT-MODAL-ALIGN：与到货验收 / 出库申请一致 */
.app-container.outWarehouse-audit-page .local-modal-content.apply-modal-root-content {
  position: relative;
  overflow: hidden;
}

.app-container.outWarehouse-audit-page.is-modal-open {
  padding-bottom: 0 !important;
}

.app-container.outWarehouse-audit-page .local-modal-mask:not(.material-filter-mask--nested) {
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  width: auto;
  position: absolute;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  box-sizing: border-box;
  overflow: hidden;
}

.app-container.outWarehouse-audit-page .local-modal-mask > .local-modal-content,
.app-container.outWarehouse-audit-page .local-modal-mask .local-modal-content.apply-modal-root-content {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  border-radius: 6px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
}

.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  box-shadow: none !important;
  overflow: visible;
}

.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell {
  padding: 4px 0 !important;
  height: 34px !important;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table tbody td {
  vertical-align: middle;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 20px !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table thead th.el-table__cell {
  padding: 4px 0 !important;
}

.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th.el-table__cell {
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

.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

/* 弹窗表头：inline-flex 保证标签与输入框同一行 */
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
  color: #606266;
}

.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

/* 仓库/科室/总金额：标签黑色；框内显示值 #F53F3F（与出库申请一致） */
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label,
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-header-amount .el-form-item__label {
  color: #303133 !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-field-value-accent .el-input__inner,
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-field-value-accent .el-input.is-disabled .el-input__inner,
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-field-value-accent .el-select .el-input__inner,
.app-container.outWarehouse-audit-page .local-modal-content .apply-modal-field-value-accent .el-select .el-input.is-disabled .el-input__inner {
  color: #F53F3F !important;
  font-weight: 600;
  -webkit-text-fill-color: #F53F3F !important;
}

/* 明细表操作列 sticky 右侧：表头「操作」正常显示 */
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table th.apply-action-col,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table th.apply-action-col {
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
  color: #334155 !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table th.apply-action-col .cell {
  color: #334155 !important;
  font-weight: 600 !important;
  text-align: center !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.apply-action-col {
  position: sticky !important;
  right: 0 !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-action-col {
  background-color: #D6EBFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col {
  background-color: #A0CBFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr:hover > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr.apply-row-selected > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr.apply-row-selected > td {
  background-color: #B8DAFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-body-wrapper tr.apply-row-selected:hover > td,
.app-container.outWarehouse-audit-page .local-modal-content .apply-detail-table .el-table__fixed-right .el-table__body tr.apply-row-selected:hover > td {
  background-color: #A0CBFF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .cell {
  overflow: visible !important;
  padding-left: 4px !important;
  padding-right: 4px !important;
  text-align: left !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-fluid-wrap,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-edit-wrap,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-batch-wrap,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-begin-date-wrap {
  display: block !important;
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box !important;
  padding: 0 !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-input,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-date-editor,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-cell-fluid-input {
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  display: block !important;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-input__inner,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .el-date-editor .el-input__inner {
  width: 100% !important;
  max-width: none !important;
  box-sizing: border-box !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__prefix,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__suffix,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__prefix,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__suffix {
  display: none !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin .el-input__inner,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-batch-input,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-begin,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table td.detail-col-fluid-input .detail-date-expiry {
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  display: block !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__header-wrapper th .cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  white-space: nowrap !important;
  word-break: keep-all !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .cell {
  vertical-align: top;
  text-align: left;
  white-space: normal;
  word-break: break-word;
  padding: 4px 6px;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .detail-text-cell-2line {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
  line-height: 1.35;
  max-height: calc(1.35em * 2 + 2px);
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-weight: 600 !important;
}
/* 明细合计：数量/金额数字 #F53F3F；「合计」汉字深色 */
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-num,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-num {
  color: #F53F3F !important;
  font-weight: 600 !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-label,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-label {
  color: #303133 !important;
  font-weight: 600 !important;
}

/* 数量/金额/价格 表头强调色 */
html body .app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent,
html body .app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent.el-table__cell,
html body .app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent .cell {
  color: #513AEF !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .detail-qty-input-center .el-input__inner {
  text-align: center !important;
}

/* 批号/生产日期/有效期：纯文本白底 */
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table td.detail-col-plain-text,
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table td.detail-col-plain-text .cell {
  background-color: #fff !important;
}
.app-container.outWarehouse-audit-page .local-modal-content .modal-detail-section .apply-detail-table .detail-plain-text {
  display: inline-block;
  width: 100%;
  background: transparent;
  border: none;
  color: #606266;
  line-height: 28px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.json-viewer-pre {
  max-height: 520px;
  overflow: auto;
  margin: 0;
  background: #f7f8fa;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 10px;
}

/* 明细变更记录：挂在页面内容框内右侧，不遮顶栏（与到货验收一致） */
.app-container.outWarehouse-audit-page .entry-change-log-drawer-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 30;
  display: flex;
  justify-content: flex-end;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-panel {
  width: 720px;
  max-width: 92%;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 12px rgba(0, 0, 0, 0.12);
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-close {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-close:hover {
  color: #409EFF;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px 16px;
  box-sizing: border-box;
}
.app-container.outWarehouse-audit-page .entry-change-log-drawer-footer {
  flex-shrink: 0;
  padding: 12px 16px;
  text-align: center;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
</style>
